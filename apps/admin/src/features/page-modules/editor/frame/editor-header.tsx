import type { ReactNode } from "react";

import type { PageModuleEditorProps } from "../page-module-editor-props";
import { DeletePageModule } from "./delete-page-module";

import { PageHeader } from "@/components/page-header/ui/page-header";
import { useTranslate } from "@/i18n/use-translate";

/** 編集画面の見出しに渡す値。 */
type EditorHeaderProps = {
  /** 編集するページモジュールと種類。 */
  pageProps: PageModuleEditorProps;
  /** 削除の確認を開いたときと閉じたときに呼ぶ関数。 */
  onDeleteOpen: (open: boolean) => void;
  /** 保存のボタン。 */
  save: ReactNode;
};

/** 作成か編集かを示す見出しと、編集のときの削除と保存の操作。 */
export const EditorHeader = ({
  pageProps: props,
  onDeleteOpen,
  save,
}: EditorHeaderProps): ReactNode => {
  const t = useTranslate();

  return (
    <PageHeader
      actions={
        props.page !== undefined && (
          <>
            <DeletePageModule
              onDeleted={props.onDeleted}
              onOpenChange={onDeleteOpen}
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
