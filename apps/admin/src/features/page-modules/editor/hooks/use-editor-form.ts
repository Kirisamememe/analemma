import { useCallback, useRef, useState } from "react";

import { pageModuleSlug, pageModuleTitle } from "@analemma/contract";
import { useFailureToast } from "@analemma/ui/primitives/overlays";

import { createEditorValues } from "../create-editor-values";
import { refusedSaveErrors } from "../logic/editor-errors";
import type { EditorValues } from "../logic/flat-content";
import { hasUnsavedChanges, toSaveSnapshot } from "../logic/save-input";
import {
  pageModuleQueryKey,
  type LoadedPageModule,
} from "../queries/page-module-query";
import { savePageModule } from "../queries/save-page-module";

import type { ApiOutputs } from "@/api/api-types";
import { useAppContext } from "@/api/app-context";
import {
  type QueryRetry,
  useApiMutation,
  useApiCache,
} from "@/api/server-state/server-state";
import { useLeaveConfirmation } from "@/api/use-leave-confirmation";
import { useBlockingStatus } from "@/components/blocking-status";
import { useAppForm, useServerErrorStore } from "@/components/forms";
import { PAGE_MODULES_QUERY_KEY } from "@/features/page-modules/queries/page-modules-query";
import { useTranslate } from "@/i18n/use-translate";

type Page = ApiOutputs["admin"]["pageModules"]["get"];
/** ページモジュールのフォームに渡す値。 */
export type PageModuleEditorProps = {
  /** 種類の定義。 */
  kind: ApiOutputs["admin"]["kinds"]["get"];
  /** 取得済みの定義の更新をやり直す操作。 */
  refreshFailure?: QueryRetry | undefined;
  /** 保存できたときに呼ぶ関数。 */
  onSaved: (page: Page) => void;
  /** 種類を選んで開いたか(focus の行き先が無ければ slug に移す)。 */
  picked?: boolean | undefined;
} & (
  | {
      /** 編集するページモジュール(作成では無し)。 */
      page?: undefined;
      /** 削除できたときに呼ぶ関数(作成では無し)。 */
      onDeleted?: undefined;
    }
  | {
      /** 編集するページモジュール。 */
      page: Page;
      /** 削除できたときに呼ぶ関数。 */
      onDeleted: () => void;
    }
);
const SCHEMAS = { slug: pageModuleSlug, title: pageModuleTitle };

const focusFirstField = (): void => {
  const main = document.querySelector("main");
  const field = main?.querySelector("input") ?? main?.querySelector("a");

  field?.focus();
};

/** ページモジュールの入力と保存の状態と、保存していない変更を残して離れるときの確かめを持つ。 */
export const useEditorForm = (
  { kind, page, onSaved }: PageModuleEditorProps,
  onEditing?: (editing: boolean) => void,
) => {
  const t = useTranslate();
  const { api } = useAppContext();
  const blockingStatus = useBlockingStatus();

  const { refresh, replace } = useApiCache();
  const root = useRef<HTMLDivElement>(null);

  const [created] = useState(() => {
    const start = createEditorValues(kind.fields, page);

    return { ...start, snapshot: toSaveSnapshot(start, start.values) };
  });

  const { values: initial, snapshot, ...base } = created;

  const saved = useRef(snapshot); // 開いたときか、最後に保存できたときのスナップショット
  const sending = useRef(false);
  const failure = useFailureToast();
  const serverErrors = useServerErrorStore();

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

        saved.current = toSaveSnapshot(base, values);

        if (isOpen) {
          blockingStatus.show(
            page === undefined
              ? {
                  status: "success",
                  title: t("pageModuleEditor.created"),
                  keepAcrossNextNavigation: true,
                  onClose: () => {
                    requestAnimationFrame(focusFirstField);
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
      failure.show(refused.message);
      finishSaving();
    },
    onError: () => {
      failure.show(t("pageModuleEditor.saveFailed"));
    },
  });

  const form = useAppForm({
    defaultValues: initial,
    canSubmitWhenInvalid: true,
    onSubmit: ({ value }) => {
      if (sending.current) return;

      failure.close();
      blockingStatus.show({
        status: "pending",
        title: t("pageModuleEditor.saving"),
      });
      serverErrors.clearAll();
      sending.current = true;
      onEditing?.(true);
      saving.mutate(value);
    },
  });

  const hasChanges = useCallback((): boolean => {
    const current = form.state.values;

    return (
      Boolean(root.current?.querySelector("[data-uncommitted-input]")) ||
      hasUnsavedChanges(created, { saved: saved.current, current })
    );
  }, [form, created]);

  const leaving = useLeaveConfirmation(hasChanges);

  const reportEditing = useCallback((): void => {
    onEditing?.(sending.current || hasChanges());
  }, [onEditing, hasChanges]);

  const finishSaving = (): void => {
    sending.current = false;

    if (root.current !== null) reportEditing();
  };

  const observeInput = useCallback(
    (node: HTMLDivElement | null) => {
      root.current = node;

      if (node === null) return;

      const observer = new MutationObserver(reportEditing);
      observer.observe(node, {
        subtree: true,
        attributes: true,
        attributeFilter: ["data-uncommitted-input"],
      });

      return () => {
        observer.disconnect();
        root.current = null;
      };
    },
    [reportEditing],
  );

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

  const changed = useCallback(
    (name: string) => {
      reportEditing();
      serverErrors.clearFor(name);
    },
    [reportEditing, serverErrors],
  ); // 入れ子の要素が props で受け取り、memo を保つ

  return {
    form,
    fields: base.fields,
    serverErrors,
    changed,
    check,
    root: observeInput,
    saving,
    leaving,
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
