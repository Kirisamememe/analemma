import type { ReactNode } from "react";

import { RefAnchor } from "@analemma/ui/primitives/ref-anchor";

import { EditorFormBody } from "./frame/editor-form-body";
import { LeaveDialog } from "./frame/leave-dialog";
import { SavePendingContext } from "./hooks/save-pending-context";
import { useEditorForm } from "./hooks/use-editor-form";
import type { PageModuleEditorProps } from "./page-module-editor-props";

export type { PageModuleEditorProps } from "./page-module-editor-props";

/** 種類の定義に沿ってページモジュールを作成・編集する、見出しとフォーム。 */
export const PageModuleEditor = (props: PageModuleEditorProps): ReactNode => {
  const {
    form,
    fields,
    root,
    serverErrors,
    uncommittedInputs,
    changed,
    check,
    saving,
    leaving,
    fieldsChanged,
    onDeleteOpen,
    syncFields,
  } = useEditorForm(props);

  return (
    <SavePendingContext value={saving.isPending}>
      <EditorFormBody
        form={form}
        fields={fields}
        root={root}
        serverErrors={serverErrors}
        uncommittedInputs={uncommittedInputs}
        changed={changed}
        check={check}
        pageProps={props}
        fieldsChanged={fieldsChanged}
        onDeleteOpen={onDeleteOpen}
      />
      <LeaveDialog leaving={leaving} />
      <RefAnchor ref={syncFields} />
    </SavePendingContext>
  );
};
