import type { ReactNode } from "react";

import type { PageModuleEditorProps } from "../page-module-editor-props";
import { DeletePageModule } from "./delete-page-module";

import { useIsSubmitting } from "@/components/forms";
import { PageHeader } from "@/components/page-header/ui/page-header";
import { useTranslate } from "@/i18n/use-translate";

/** 編集画面の見出しに渡す値。 */
type Props = {
  /** 編集するページモジュールと種類。 */
  pageProps: PageModuleEditorProps;
  /** 保存のボタン。 */
  save: ReactNode;
};

/** 作成か編集かを示す見出しと、編集のときの削除と保存の操作。 */
export const EditorHeader = ({ pageProps: props, save }: Props): ReactNode => {
  const t = useTranslate();
  const isSubmitting = useIsSubmitting();

  return (
    <PageHeader
      actions={
        props.page !== undefined && (
          <>
            <DeletePageModule
              isDisabled={isSubmitting}
              onDeleted={props.onDeleted}
              page={props.page}
            />
            {save}
          </>
        )
      }
      description={t("pageModuleEditor.kindOf", { kind: props.kind.label })}
      title={t(
        props.page === undefined
          ? "pageModuleEditor.new"
          : "pageModuleEditor.edit",
      )}
    />
  );
};
