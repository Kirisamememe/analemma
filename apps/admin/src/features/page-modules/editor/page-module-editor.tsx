import type { ReactNode } from "react";

import { SaveReviewDialog } from "./changes/review/save-review-dialog";
import { EditorFormBody } from "./frame/editor-form-body";
import { LeaveDialog } from "./frame/leave-dialog";
import { useEditorForm } from "./hooks/use-editor-form";
import { PageOperationsProvider } from "./operations/page-operations-provider";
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
    review,
    changes,
    changed,
    reset,
    check,
    leaving,
  } = useEditorForm(props);

  const body = (
    <EditorFormBody
      form={form}
      fields={fields}
      root={root}
      serverErrors={serverErrors}
      uncommittedInputs={uncommittedInputs}
      changes={changes}
      review={review}
      changed={changed}
      check={check}
      pageProps={props}
    />
  );

  return (
    <>
      {props.page === undefined ? (
        body
      ) : (
        <PageOperationsProvider
          changes={changes}
          onDeleted={props.onDeleted}
          onReset={reset}
          page={props.page}
          screen={root}
        >
          {body}
        </PageOperationsProvider>
      )}
      <SaveReviewDialog
        isPublished={props.page?.published === true}
        review={review}
      />
      <LeaveDialog leaving={leaving} />
    </>
  );
};
