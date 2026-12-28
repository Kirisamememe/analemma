import { memo, type ReactNode, useId, useRef } from "react";

import { EditorLayout } from "../../ui/editor/editor-layout";
import type { useEditorForm } from "../hooks/use-editor-form";
import type { PageModuleEditorProps } from "../page-module-editor-props";
import { EditorPanel } from "../panel/editor-panel";
import { PanelPopover } from "../panel/panel-popover";
import { EditorFields } from "./editor-fields";
import { EditorHeader } from "./editor-header";

import { ChangedFieldsContext } from "@/components/forms";
import { useIsDisplayed } from "@/components/shell/ui/hooks/use-is-displayed";

type Editor = ReturnType<typeof useEditorForm>;

/** フォーム本体に渡す値。 */
type Props = Pick<
  Editor,
  | "form"
  | "fields"
  | "root"
  | "serverErrors"
  | "uncommittedInputs"
  | "changes"
  | "review"
  | "changed"
  | "reset"
  | "check"
> & {
  /** 編集するページモジュールと種類。 */
  pageProps: PageModuleEditorProps;
};

const EditorFormBodyContent = ({
  form,
  fields,
  root,
  serverErrors,
  uncommittedInputs,
  changes,
  review,
  changed,
  reset,
  check,
  pageProps,
}: Props): ReactNode => {
  const focusedOnPick = useRef(false);
  const formId = useId();
  const { attach, isDisplayed: isWide } = useIsDisplayed();

  const bindFirstInput = (input: HTMLInputElement | null): void => {
    if (input !== null && pageProps.picked === true && !focusedOnPick.current) {
      focusedOnPick.current = true;
      const active = document.activeElement;

      if (active === null || active === document.body) input.focus();
    }
  };

  return (
    <form.AppForm>
      <form.Form
        id={formId}
        serverErrors={serverErrors}
        uncommittedInputs={uncommittedInputs}
      >
        <EditorLayout
          heading={
            <EditorHeader
              actions={
                !isWide && (
                  <PanelPopover
                    changes={changes}
                    form={form}
                    onReset={reset}
                    pageProps={pageProps}
                  />
                )
              }
              changes={changes}
              form={form}
              formId={formId}
              pageProps={pageProps}
              review={review}
            />
          }
          panel={
            isWide && (
              <EditorPanel
                changes={changes}
                form={form}
                onReset={reset}
                pageProps={pageProps}
              />
            )
          }
          panelRef={attach}
          ref={root}
        >
          <ChangedFieldsContext
            value={pageProps.page === undefined ? undefined : changes}
          >
            <EditorFields
              form={form}
              fields={fields}
              check={check}
              changed={changed}
              kindLabel={pageProps.kind.label}
              firstInputRef={bindFirstInput}
              manageTagsHref={pageProps.manageTagsHref}
            />
          </ChangedFieldsContext>
        </EditorLayout>
      </form.Form>
    </form.AppForm>
  );
};

/** 保存中の切り替えでフォーム全体と入力欄を描き直さないように切り出したフォーム本体。 */
export const EditorFormBody = memo(EditorFormBodyContent);
