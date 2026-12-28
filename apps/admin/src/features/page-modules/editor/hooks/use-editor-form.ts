import { useRef, useState } from "react";

import { pageModuleSlug, pageModuleTitle } from "@analemma/contract";
import { useToast } from "@analemma/ui/primitives/overlays";

import {
  pageModuleQueryKey,
  pageModuleScope,
  type LoadedPageModule,
} from "../../queries/page-module-query";
import { useSaveReview } from "../changes/hooks/use-save-review";
import { collectChanges } from "../changes/logic/changes";
import { isPageField, resetContent } from "../changes/logic/reset-field";
import { createEditorValues } from "../create-editor-values";
import { refusedSaveErrors } from "../logic/editor-errors";
import type { EditorValues } from "../logic/flat-content";
import type { PageModuleEditorProps } from "../page-module-editor-props";
import { savePageModule } from "../queries/save-page-module";
import { useChangeTracker } from "./use-change-tracker";
import { useSavedValues } from "./use-saved-values";

import { useAppContext } from "@/api/app-context";
import { useApiMutation, useApiCache } from "@/api/server-state/server-state";
import { useLeaveConfirmation } from "@/api/use-leave-confirmation";
import {
  useAppForm,
  useServerErrorStore,
  useUncommittedInputStore,
} from "@/components/forms";
import { PAGE_MODULES_QUERY_KEY } from "@/features/page-modules/queries/page-modules-query";
import { PUBLISHED_VALUES_QUERY_KEY } from "@/features/page-modules/queries/published-values-query";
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

  const [{ initial, base }] = useState(() => {
    const { values, ...rest } = createEditorValues(kind.fields, page);

    return { initial: values, base: rest };
  });

  const saved = useSavedValues(initial);
  const toast = useToast();

  const failureToastId = `save-page-module:${page === undefined ? `new:${kind.name}` : page.id}`;

  const serverErrors = useServerErrorStore();
  const uncommittedInputs = useUncommittedInputStore();
  const review = useSaveReview();

  const saving = useApiMutation({
    ...(page === undefined ? {} : { scope: pageModuleScope(page.id) }), // 作成には、順番を守る公開の操作が無い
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
        const { title } = result.data; // server が前後の空白を除いた値

        saved.replace({ ...values, title });
        toast.show({
          tone: "success",
          message: t(
            page === undefined
              ? "pageModuleEditor.created"
              : "pageModuleEditor.saved",
          ),
        });

        if (root.current !== null) {
          if (title !== values.title) form.setFieldValue("title", title);

          onSaved(result.data);

          if (page !== undefined) {
            await replace(pageModuleQueryKey(page.id), {
              _tag: "Succeeded",
              data: result.data,
            } satisfies LoadedPageModule);
          }
        }

        await refresh(PAGE_MODULES_QUERY_KEY);
        await refresh(PUBLISHED_VALUES_QUERY_KEY); // slug を変えると、記事の載っている一覧も変わる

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
      if (page !== undefined) {
        const pair = { saved: saved.get(), current: value };
        const changed = collectChanges(base.fields, pair);

        if (changed.length === 0) return; // 確定前の入力だけなら、送る変更が無い

        if (!(await review.ask({ ...pair, changes: changed }))) return;
      }

      toast.close(failureToastId);
      serverErrors.clearAll();
      await saving.mutateAndWait(value); // 待つ間は `isSubmitting` が立ち、欄とボタンの操作を止める
      await review.close(); // focus が戻った後に、誤りの欄へ移せるようにする
    },
  });

  const changes = useChangeTracker({
    fields: base.fields,
    form,
    saved,
    uncommittedInputs,
  });

  const leaving = useLeaveConfirmation(changes.hasChanges);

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

  const reset = (name: string): void => {
    if (isPageField(name)) {
      form.setFieldValue(name, saved.get()[name]);
      void form.validateField(name, "blur");
    } else {
      const next = resetContent(name, {
        saved: saved.get(),
        current: form.state.values,
      });

      form.setFieldValue("content", next.content);
      form.setFieldValue("items", next.items);
    }

    serverErrors.clearAround(name);
  };

  return {
    form,
    base,
    serverErrors,
    uncommittedInputs,
    review,
    changes,
    changed,
    reset,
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
