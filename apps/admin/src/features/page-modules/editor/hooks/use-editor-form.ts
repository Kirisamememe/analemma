import { useCallback, useContext, useRef, useState } from "react";

import { pageModuleSlug, pageModuleTitle } from "@analemma/contract";
import { focusFirstInvalidField } from "@analemma/ui/primitives/form-fields";
import { useFailureToast } from "@analemma/ui/primitives/overlays";

import { createEditorValues } from "../create-editor-values";
import {
  clearChangedErrors,
  type FieldErrors,
  type RefusedSave,
  refusedSaveErrors,
} from "../logic/editor-errors";
import type { EditorValues } from "../logic/flat-content";
import { hasUnsavedChanges, toSaveSnapshot } from "../logic/save-input";
import {
  pageModuleQueryKey,
  type LoadedPageModule,
} from "../queries/page-module-query";
import { savePageModule } from "../queries/save-page-module";
import { SaveStatusContext } from "./save-status-context";

import type { ApiOutputs } from "@/api/api-types";
import { useAppContext } from "@/api/app-context";
import {
  type QueryRetry,
  useApiMutation,
  useApiCache,
} from "@/api/server-state/server-state";
import { useLeaveConfirmation } from "@/api/use-leave-confirmation";
import { useAppForm } from "@/components/forms";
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

/** ページモジュールの入力と保存の状態と、保存していない変更を残して離れるときの確かめを持つ。 */
export const useEditorForm = (
  { kind, page, onSaved }: PageModuleEditorProps,
  onEditing?: (editing: boolean) => void,
) => {
  const t = useTranslate();
  const { api } = useAppContext();
  const setSaveStatus = useContext(SaveStatusContext);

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
  const [errors, setErrors] = useState<FieldErrors>({});
  const [imageErrors, setImageErrors] = useState<RefusedSave["images"]>();
  const focusOnRender = useRef<FieldErrors>(undefined);

  const attachRoot = useCallback(
    (element: HTMLDivElement | null) => {
      root.current = element;

      if (element !== null && focusOnRender.current === errors) {
        focusOnRender.current = undefined;
        focusFirstInvalidField(element);
      }
    },
    [errors],
  );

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
        if (root.current !== null) setSaveStatus(undefined);

        throw error;
      }
    },
    onSuccess: async ({ values, result }) => {
      if (result._tag === "Succeeded") {
        const isOpen = root.current !== null;

        saved.current = toSaveSnapshot(base, values);

        if (isOpen) {
          setSaveStatus(page === undefined ? "created" : "saved");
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

      if (root.current !== null) setSaveStatus(undefined);

      const refused = refusedSaveErrors(result, t);

      setImageErrors(refused.images);

      focusOnRender.current = refused.fields;
      setErrors(refused.fields);
      failure.show(refused.message);
      finishSaving();
    },
    onError: () => {
      failure.show(t("pageModuleEditor.saveFailed"));
      finishSaving();
    },
  });

  const form = useAppForm({
    defaultValues: initial,
    canSubmitWhenInvalid: true,
    onSubmit: ({ value }) => {
      failure.close();
      setSaveStatus("pending");
      setErrors({});
      setImageErrors(undefined);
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

  const observeInput = (node: HTMLDivElement | null) => {
    attachRoot(node);

    if (node === null) return;

    const observer = new MutationObserver(reportEditing);
    observer.observe(node, {
      subtree: true,
      attributes: true,
      attributeFilter: ["data-uncommitted-input"],
    });

    return () => {
      observer.disconnect();
      attachRoot(null);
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

  const changed = useCallback(
    (name: string) => {
      reportEditing();
      setErrors((previous) => clearChangedErrors(previous, name));
    },
    [reportEditing],
  ); // 入れ子の要素が props で受け取り、memo を保つ

  return {
    form,
    fields: base.fields,
    errors,
    imageErrors,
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
