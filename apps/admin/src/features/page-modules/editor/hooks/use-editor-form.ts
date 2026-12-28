import { useRef, useState } from "react";

import { pageModuleSlug, pageModuleTitle } from "@analemma/contract";
import { useToast } from "@analemma/ui/primitives/overlays";

import { createEditorValues } from "../create-editor-values";
import { refusedSaveErrors } from "../logic/editor-errors";
import type { EditorValues } from "../logic/flat-content";
import { hasUnsavedChanges, toSaveSnapshot } from "../logic/save-input";
import type { PageModuleEditorProps } from "../page-module-editor-props";
import {
  pageModuleQueryKey,
  pageModuleScope,
  type LoadedPageModule,
} from "../queries/page-module-query";
import { savePageModule } from "../queries/save-page-module";

import { useAppContext } from "@/api/app-context";
import { useApiMutation, useApiCache } from "@/api/server-state/server-state";
import { useLeaveConfirmation } from "@/api/use-leave-confirmation";
import {
  useAppForm,
  useServerErrorStore,
  useUncommittedInputStore,
} from "@/components/forms";
import { PAGE_MODULES_QUERY_KEY } from "@/features/page-modules/queries/page-modules-query";
import { useTranslate } from "@/i18n/use-translate";

const SCHEMAS = { slug: pageModuleSlug, title: pageModuleTitle };

/** ページモジュールの入力と保存の状態と、保存していない変更を残して離れるときの確かめを持つ。 */
export const useEditorForm = ({
  kind,
  page,
  onSaved,
}: Pick<PageModuleEditorProps, "kind" | "page" | "onSaved">) => {
  const t = useTranslate();
  const { api } = useAppContext();

  const { refresh, replace } = useApiCache();
  const root = useRef<HTMLDivElement>(null);

  const [{ values: initial, ...base }] = useState(() =>
    createEditorValues(kind.fields, page),
  );

  const saved = useRef(toSaveSnapshot(base, initial)); // 開いたときか、最後に保存できたときのスナップショット
  const toast = useToast();

  const failureToastId = `save-page-module:${page === undefined ? `new:${kind.name}` : page.id}`;

  const serverErrors = useServerErrorStore();
  const uncommittedInputs = useUncommittedInputStore();

  const saving = useApiMutation({
    scope: pageModuleScope(page?.id ?? "new"),
    send: async (values: EditorValues) => ({
      values,
      result: await savePageModule(api, {
        ...base,
        target: page === undefined ? { kind: kind.name } : { id: page.id },
        values,
      }),
    }),
    onSuccess: async ({ values, result }) => {
      if (result._tag === "Succeeded") {
        saved.current = toSaveSnapshot(base, values);
        toast.show({
          tone: "success",
          message: t(
            page === undefined
              ? "pageModuleEditor.created"
              : "pageModuleEditor.saved",
          ),
        });

        if (root.current !== null) {
          onSaved(result.data);

          if (page !== undefined) {
            await replace(pageModuleQueryKey(page.id), {
              _tag: "Succeeded",
              data: result.data,
            } satisfies LoadedPageModule);
          }
        }

        await refresh(PAGE_MODULES_QUERY_KEY);

        return;
      }

      void refresh(PAGE_MODULES_QUERY_KEY); // ほかの端末で消されていたときも、一覧を合わせる

      const refused = refusedSaveErrors(result, t);

      serverErrors.replace(refused.fields);
      toast.show({
        id: failureToastId,
        tone: "danger",
        message: refused.message,
      });
    },
    onError: () => {
      void refresh(PAGE_MODULES_QUERY_KEY); // 保存できてから応答だけが失敗したときも、一覧を合わせる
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
    onSubmit: async ({ value }) => {
      toast.close(failureToastId);
      serverErrors.clearAll();
      await saving.mutateAndWait(value); // 待つ間は `isSubmitting` が立ち、欄とボタンの操作を止める
    },
  });

  const hasChanges = (): boolean => {
    const current = form.state.values;

    return (
      uncommittedInputs.hasAny() ||
      hasUnsavedChanges(base, { saved: saved.current, current })
    );
  };

  const leaving = useLeaveConfirmation(hasChanges);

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
  };

  return {
    form,
    fields: base.fields,
    serverErrors,
    uncommittedInputs,
    changed,
    check,
    root,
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
