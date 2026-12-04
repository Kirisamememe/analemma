import { memo, type ReactNode, useRef } from "react";

import { Stack } from "@analemma/ui/layout";
import { Notice } from "@analemma/ui/primitives/notice";

import type { useEditorForm } from "../hooks/use-editor-form";
import type { PageModuleEditorProps } from "../page-module-editor-props";
import { EditorFields } from "./editor-fields";
import { EditorHeader } from "./editor-header";
import { SaveButton } from "./save-button";

import { useBlockingStatus } from "@/components/blocking-status";
import { KindRefreshNotice } from "@/features/page-modules/kinds/kind-refresh-notice";
import { useTranslate } from "@/i18n/use-translate";

type Editor = ReturnType<typeof useEditorForm>;

/** フォーム本体に渡す値。 */
type EditorFormBodyProps = Pick<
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
  /** 削除の確認を開いたときと閉じたときに呼ぶ関数。 */
  onDeleteOpen: (open: boolean) => void;
  /** 入力を始めた後に項目が更新されたか。 */
  fieldsChanged: boolean;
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
  onDeleteOpen,
  fieldsChanged,
}: EditorFormBodyProps): ReactNode => {
  const t = useTranslate();
  const blockingStatus = useBlockingStatus();
  const firstInput = useRef<HTMLInputElement>(null);
  const unregisterFocus = useRef<(() => void) | undefined>(undefined);
  const focusedOnPick = useRef(false);
  const save = <SaveButton />;

  const bindFirstInput = (input: HTMLInputElement | null): void => {
    firstInput.current = input;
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
    <div ref={root}>
      <form.AppForm>
        <form.Form
          serverErrors={serverErrors}
          uncommittedInputs={uncommittedInputs}
        >
          <Stack gap={8}>
            <EditorHeader
              pageProps={pageProps}
              onDeleteOpen={onDeleteOpen}
              save={save}
            />
            {pageProps.refreshFailure !== undefined && (
              <KindRefreshNotice
                source="definition"
                refreshFailure={pageProps.refreshFailure}
                onRestoreFocus={() => {
                  firstInput.current?.focus();
                }}
              />
            )}
            {fieldsChanged && (
              <Notice tone="warning">
                {t("pageModuleEditor.updatedFields")}
              </Notice>
            )}
            <EditorFields
              form={form}
              fields={fields}
              check={check}
              changed={changed}
              firstInputRef={bindFirstInput}
              save={save}
            />
          </Stack>
        </form.Form>
      </form.AppForm>
    </div>
  );
};

/** 保存中の切り替えでフォーム全体と入力欄を描き直さないように切り出したフォーム本体。 */
export const EditorFormBody = memo(EditorFormBodyContent);
