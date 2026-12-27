import { memo, type ReactNode, useRef } from "react";

import { VStack } from "@analemma/ui/layout";

import type { useEditorForm } from "../hooks/use-editor-form";
import type { PageModuleEditorProps } from "../page-module-editor-props";
import { EditorFields } from "./editor-fields";
import { EditorHeader } from "./editor-header";
import { SaveButton } from "./save-button";

type Editor = ReturnType<typeof useEditorForm>;

/** フォーム本体に渡す値。 */
type Props = Pick<
  Editor,
  | "form"
  | "fields"
  | "root"
  | "serverErrors"
  | "uncommittedInputs"
  | "changed"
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
  changed,
  check,
  pageProps,
}: Props): ReactNode => {
  const focusedOnPick = useRef(false);
  const save = <SaveButton />;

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
        serverErrors={serverErrors}
        uncommittedInputs={uncommittedInputs}
      >
        <VStack gap={8} ref={root}>
          <EditorHeader pageProps={pageProps} save={save} />
          <EditorFields
            form={form}
            fields={fields}
            check={check}
            changed={changed}
            firstInputRef={bindFirstInput}
            manageTagsHref={pageProps.manageTagsHref}
            save={save}
          />
        </VStack>
      </form.Form>
    </form.AppForm>
  );
};

/** 保存中の切り替えでフォーム全体と入力欄を描き直さないように切り出したフォーム本体。 */
export const EditorFormBody = memo(EditorFormBodyContent);
