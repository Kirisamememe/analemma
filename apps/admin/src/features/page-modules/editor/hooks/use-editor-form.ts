import { useRef, useState, useSyncExternalStore } from "react";

import {
  type FieldDefinition,
  pageModuleSlug,
  pageModuleTitle,
} from "@analemma/contract";
import { useToast } from "@analemma/ui/primitives/overlays";

import { createEditorValues } from "../create-editor-values";
import { refusedSaveErrors } from "../logic/editor-errors";
import { sameFieldDefinitions } from "../logic/editor-fields";
import type { EditorValues } from "../logic/flat-content";
import { hasUnsavedChanges, toSaveSnapshot } from "../logic/save-input";
import type { PageModuleEditorProps } from "../page-module-editor-props";
import {
  pageModuleQueryKey,
  type LoadedPageModule,
} from "../queries/page-module-query";
import { savePageModule } from "../queries/save-page-module";

import type { ApiOutputs } from "@/api/api-types";
import { useAppContext } from "@/api/app-context";
import { useApiMutation, useApiCache } from "@/api/server-state/server-state";
import { useLeaveConfirmation } from "@/api/use-leave-confirmation";
import { useBlockingStatus } from "@/components/blocking-status";
import {
  useAppForm,
  useServerErrorStore,
  useUncommittedInputStore,
} from "@/components/forms";
import { toastId } from "@/components/logic/toast-id";
import { PAGE_MODULES_QUERY_KEY } from "@/features/page-modules/queries/page-modules-query";
import { useTranslate } from "@/i18n/use-translate";

type Page = ApiOutputs["admin"]["pageModules"]["get"];
const SCHEMAS = { slug: pageModuleSlug, title: pageModuleTitle };

const createEditorState = (
  fields: readonly FieldDefinition[],
  page: Page | undefined,
) => {
  const start = createEditorValues(fields, page);

  return { ...start, snapshot: toSaveSnapshot(start, start.values) };
};

type EditorState = ReturnType<typeof createEditorState>;

type EditorViewState = {
  /** 表示中の項目と初期値。 */
  readonly created: EditorState;
  /** 入力を始めた後に項目が更新されたか。 */
  readonly fieldsChanged: boolean;
};

type EditorStore = {
  /** 現在の表示状態を返す。 */
  readonly get: () => EditorViewState;
  /** 表示中の項目と初期値を置き換える。 */
  readonly setCreated: (next: EditorState) => void;
  /** 項目の更新案内の有無を切り替える。 */
  readonly setFieldsChanged: (changed: boolean) => void;
  /** 状態の更新を購読する。 */
  readonly subscribe: (listener: () => void) => () => void;
};

const createEditorStore = (initial: EditorState): EditorStore => {
  let state: EditorViewState = { created: initial, fieldsChanged: false };
  const listeners = new Set<() => void>();

  const emit = (next: EditorViewState): void => {
    state = next;

    for (const listener of listeners) {
      listener();
    }
  };

  return {
    get: () => state,
    setCreated: (created) => {
      emit({ created, fieldsChanged: false });
    },
    setFieldsChanged: (fieldsChanged) => {
      if (state.fieldsChanged === fieldsChanged) return;

      emit({ ...state, fieldsChanged });
    },
    subscribe: (listener) => {
      listeners.add(listener);

      return () => {
        listeners.delete(listener);
      };
    },
  };
};

/** ページモジュールの入力と保存の状態と、保存していない変更を残して離れるときの確かめを持つ。 */
export const useEditorForm = ({
  kind,
  page,
  onSaved,
}: PageModuleEditorProps) => {
  const t = useTranslate();
  const { api } = useAppContext();
  const blockingStatus = useBlockingStatus();

  const { refresh, replace } = useApiCache();
  const root = useRef<HTMLDivElement>(null);

  const [store] = useState(() =>
    createEditorStore(createEditorState(kind.fields, page)),
  );

  const { created, fieldsChanged } = useSyncExternalStore(
    store.subscribe,
    store.get,
  );

  const { values: initial, snapshot, ...base } = created;

  const saved = useRef(snapshot); // 開いたときか、最後に保存できたときのスナップショット
  const lastSavedPage = useRef(page);
  const sending = useRef(false);
  const deleting = useRef(false);
  const latestFields = useRef<readonly FieldDefinition[]>(kind.fields);
  const toast = useToast();

  const failureToastId = toastId(
    "save-page-module",
    page === undefined ? `new:${kind.name}` : page.id,
  );

  const serverErrors = useServerErrorStore();
  const uncommittedInputs = useUncommittedInputStore();

  // --------------------
  // 保存
  // --------------------
  const saving = useApiMutation({
    send: async (values: EditorValues) => {
      try {
        const result = await savePageModule(api, {
          ...base,
          target: page === undefined ? { kind: kind.name } : { id: page.id },
          values,
        });

        return { values, result };
      } catch (error) {
        if (root.current !== null) blockingStatus.clear();

        finishSaving();

        throw error;
      }
    },
    onSuccess: async ({ values, result }) => {
      if (result._tag === "Succeeded") {
        const isOpen = root.current !== null;

        lastSavedPage.current = result.data;
        saved.current = toSaveSnapshot(base, values);

        if (isOpen) {
          blockingStatus.show(
            page === undefined
              ? {
                  status: "success",
                  title: t("pageModuleEditor.created"),
                  keepAcrossNextNavigation: true,
                  onClose: () => {
                    requestAnimationFrame(() => {
                      blockingStatus.focusTarget();
                    });
                  },
                }
              : {
                  status: "success",
                  title: t("pageModuleEditor.saved"),
                },
          );
          onSaved(result.data);
        }

        if (isOpen && page !== undefined) {
          await replace(pageModuleQueryKey(page.id), {
            _tag: "Succeeded",
            data: result.data,
          } satisfies LoadedPageModule);
        }

        await refresh(PAGE_MODULES_QUERY_KEY);
        finishSaving();

        return;
      }

      if (root.current !== null) blockingStatus.clear();

      const refused = refusedSaveErrors(result, t);

      serverErrors.replace(refused.fields);
      toast.show({
        id: failureToastId,
        tone: "danger",
        message: refused.message,
      });
      finishSaving();
    },
    onError: () => {
      toast.show({
        id: failureToastId,
        tone: "danger",
        message: t("pageModuleEditor.saveFailed"),
      });
    },
  });

  const form = useAppForm({
    defaultValues: initial,
    canSubmitWhenInvalid: true,
    onSubmit: ({ value }) => {
      if (sending.current) return;

      toast.close(failureToastId);
      blockingStatus.show({
        status: "pending",
        title: t("pageModuleEditor.saving"),
      });
      serverErrors.clearAll();
      sending.current = true;
      saving.mutate(value);
    },
  });

  const hasChanges = (): boolean => {
    const current = form.state.values;

    return (
      uncommittedInputs.hasAny() ||
      hasUnsavedChanges(store.get().created, { saved: saved.current, current })
    );
  };

  const leaving = useLeaveConfirmation(hasChanges);

  // --------------------
  // 種類の定義の更新
  // --------------------
  const applyFields = (nextFields: readonly FieldDefinition[]): void => {
    const next = createEditorState(nextFields, lastSavedPage.current);

    saved.current = next.snapshot;
    serverErrors.clearAll();
    store.setCreated(next);
    form.reset(next.values);
  };

  const reconcileFields = (nextFields: readonly FieldDefinition[]): void => {
    if (sameFieldDefinitions(store.get().created.fields, nextFields)) {
      store.setFieldsChanged(false);

      return;
    }

    if (sending.current || deleting.current) return;

    if (hasChanges()) {
      store.setFieldsChanged(true);

      return;
    }

    applyFields(nextFields);
  };

  const finishSaving = (): void => {
    sending.current = false;

    if (root.current !== null) reconcileFields(latestFields.current);
  };

  const syncFields = (node: HTMLSpanElement | null): void => {
    if (node === null) return;

    const currentFields = store.get().created.fields;

    latestFields.current = sameFieldDefinitions(currentFields, kind.fields)
      ? currentFields
      : kind.fields;
    reconcileFields(latestFields.current);
  };

  const onDeleteOpen = (open: boolean): void => {
    deleting.current = open;

    if (!open && root.current !== null) reconcileFields(latestFields.current);
  };

  const checkPendingFields = (): void => {
    if (
      !sameFieldDefinitions(store.get().created.fields, latestFields.current)
    ) {
      reconcileFields(latestFields.current);
    }
  };

  // --------------------
  // 入力の監視と検証
  // --------------------
  const observeInput = (node: HTMLDivElement | null) => {
    root.current = node;

    if (node === null) return;

    const unsubscribe = uncommittedInputs.subscribe(checkPendingFields);

    return () => {
      unsubscribe();
      root.current = null;
    };
  };

  const check =
    (key: "slug" | "title") =>
    ({ value }: Record<"value", string>) =>
      SCHEMAS[key].safeParse(value).success
        ? undefined
        : t(
            key === "slug"
              ? "pageModuleEditor.invalidSlug"
              : "pageModuleEditor.invalidTitle",
          );

  const changed = (name: string) => {
    serverErrors.clearFor(name);
    checkPendingFields();
  };

  return {
    form,
    fields: base.fields,
    serverErrors,
    uncommittedInputs,
    changed,
    check,
    root: observeInput,
    saving,
    leaving,
    fieldsChanged,
    onDeleteOpen,
    syncFields,
  };
};

/** ページモジュールの各項目が使うフォーム。 */
export type EditorForm = ReturnType<typeof useEditorForm>["form"];

type AnyEditorField = Parameters<
  Parameters<EditorForm["AppField"]>[0]["children"]
>[0];

/** 中身の項目の入力欄を描くのに使う、フォームの項目の部品と値。 */
export type EditorField = Pick<
  AnyEditorField,
  "TextField" | "TextArea" | "NumberField" | "Checkbox" | "DateField" | "Select"
> & {
  /** 項目の今の値。 */
  readonly state: Record<"value", unknown>;
  /** 項目の値を替える関数。 */
  readonly handleChange: (value: string | null) => void;
};
