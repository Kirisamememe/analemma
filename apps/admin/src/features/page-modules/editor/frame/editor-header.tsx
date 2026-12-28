import type { ReactNode } from "react";

import type { SaveReview } from "../changes/hooks/use-save-review";
import type { ChangeTracker } from "../hooks/use-change-tracker";
import type { EditorForm } from "../hooks/use-editor-form";
import type { PageModuleEditorProps } from "../page-module-editor-props";
import { DeletePageModule } from "./delete-page-module";
import { SaveButton } from "./save-button";

import { useIsSubmitting } from "@/components/forms";
import { BarActions } from "@/components/shell/ui/page-bar/bar-actions";
import { BarHeading } from "@/components/shell/ui/page-bar/bar-heading";
import { useTranslate } from "@/i18n/use-translate";

/** 編集画面の見出しに渡す値。 */
type Props = {
  /** 保存した値との違いを答える store。 */
  changes: ChangeTracker;
  /** 保存の前に変更を見せる store。 */
  review: SaveReview;
  /** タイトルの入力を読むフォーム。 */
  form: EditorForm;
  /** 保存のボタンが送るフォームの ID。 */
  formId: string;
  /** 編集するページモジュールと種類。 */
  pageProps: PageModuleEditorProps;
};

/** 入力中のタイトルを出す見出しと、帯に出す削除と保存の操作。 */
export const EditorHeader = ({
  changes,
  review,
  form,
  formId,
  pageProps: { page, onDeleted },
}: Props): ReactNode => {
  const t = useTranslate();
  const isSubmitting = useIsSubmitting();
  const untitled = page === undefined ? t("pageModuleEditor.new") : page.title;

  return (
    <>
      <BarActions>
        {page !== undefined && (
          <DeletePageModule
            isDisabled={isSubmitting}
            onDeleted={onDeleted}
            page={page}
          />
        )}
        <SaveButton changes={changes} form={formId} review={review} />
      </BarActions>
      <form.Subscribe selector={({ values }) => values.title.trim()}>
        {(typed) => <BarHeading title={typed === "" ? untitled : typed} />}
      </form.Subscribe>
    </>
  );
};
