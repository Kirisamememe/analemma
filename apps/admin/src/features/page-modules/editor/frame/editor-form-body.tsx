import { memo, type ReactNode } from "react";

import { Stack } from "@analemma/ui/layout";
import { Notice } from "@analemma/ui/primitives/notice";

import type { useEditorForm } from "../hooks/use-editor-form";
import type { PageModuleEditorProps } from "../page-module-editor-props";
import { EditorFields } from "./editor-fields";
import { EditorHeader } from "./editor-header";
import { SaveButton } from "./save-button";

import { KindRefreshNotice } from "@/features/page-modules/kinds/kind-refresh-notice";
import { useTranslate } from "@/i18n/use-translate";

type Editor = ReturnType<typeof useEditorForm>;

/** フォーム本体に渡す値。 */
type EditorFormBodyProps = Pick<
  Editor,
  "form" | "fields" | "root" | "serverErrors" | "changed" | "check"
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
  changed,
  check,
  pageProps,
  onDeleteOpen,
  fieldsChanged,
}: EditorFormBodyProps): ReactNode => {
  const t = useTranslate();
  const save = <SaveButton />;

  return (
    <div ref={root}>
      <form.AppForm>
        <form.Form serverErrors={serverErrors}>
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
              picked={pageProps.picked === true}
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
