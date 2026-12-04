import { memo, type ReactNode } from "react";

import { SavePendingContext } from "../hooks/save-pending-context";
import {
  type PageModuleEditorProps,
  useEditorForm,
} from "../hooks/use-editor-form";
import { EditorFormBody } from "./editor-form-body";
import { LeaveDialog } from "./leave-dialog";

/** 作成と編集のフォームの全体に渡す値。 */
type EditorContentProps = {
  /** 編集するページモジュールと種類。 */
  pageProps: PageModuleEditorProps;
  /** 未保存の入力があるかが変わったときに呼ぶ関数。 */
  onEditing: (editing: boolean) => void;
  /** 削除の確認を開いたときと閉じたときに呼ぶ関数。 */
  onDeleteOpen: (open: boolean) => void;
  /** 入力を始めた後に項目が更新されたか。 */
  fieldsChanged: boolean;
};

const Content = ({
  pageProps: props,
  onEditing,
  onDeleteOpen,
  fieldsChanged,
}: EditorContentProps): ReactNode => {
  const { form, fields, root, serverErrors, changed, check, saving, leaving } =
    useEditorForm(props, onEditing);

  return (
    <SavePendingContext value={saving.isPending}>
      <EditorFormBody
        form={form}
        fields={fields}
        root={root}
        serverErrors={serverErrors}
        changed={changed}
        check={check}
        pageProps={props}
        fieldsChanged={fieldsChanged}
        onDeleteOpen={onDeleteOpen}
      />
      <LeaveDialog leaving={leaving} />
    </SavePendingContext>
  );
};

/** 見出し・知らせ・欄と、離れる前の確かめを並べた、作成と編集のフォームの全体。 */
export const EditorContent = memo(Content);
