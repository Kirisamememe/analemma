import { memo, type ReactNode, useRef } from "react";

import { VStack } from "@analemma/ui/layout";

import type { useEditorForm } from "../hooks/use-editor-form";
import type { PageModuleEditorProps } from "../page-module-editor-props";
import { EditorFields } from "./editor-fields";
import { EditorHeader } from "./editor-header";
import { SaveButton } from "./save-button";

import { useBlockingStatus } from "@/components/blocking-status";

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
  const blockingStatus = useBlockingStatus();
  const unregisterFocus = useRef<(() => void) | undefined>(undefined);
  const focusedOnPick = useRef(false);
  const save = <SaveButton />;

  const bindFirstInput = (input: HTMLInputElement | null): void => {
    unregisterFocus.current?.();
    unregisterFocus.current =
      input === null
        ? undefined
        : blockingStatus.registerFocusTarget(() => {
            input.focus();

            return document.activeElement === input;
          });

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
            save={save}
          />
        </VStack>
      </form.Form>
    </form.AppForm>
  );
};

/** 保存中の切り替えでフォーム全体と入力欄を描き直さないように切り出したフォーム本体。 */
export const EditorFormBody = memo(EditorFormBodyContent);
