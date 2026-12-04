import type { ReactNode } from "react";

import { Cluster, Stack } from "@analemma/ui/layout";

import { ContentFields } from "../content-fields";
import type { useEditorForm } from "../hooks/use-editor-form";
import { PageFields } from "./page-fields";

type Editor = ReturnType<typeof useEditorForm>;

/** フォームの欄の並びに渡す値。 */
type EditorFieldsProps = Pick<
  Editor,
  "form" | "fields" | "check" | "changed"
> & {
  /** 先頭の入力欄の要素を受け取る ref callback。 */
  firstInputRef?: ((input: HTMLInputElement | null) => void) | undefined;
  /** 保存のボタン。 */
  save: ReactNode;
};

/** ページの欄、種類の定義の項目、保存のボタンを縦に並べる。 */
export const EditorFields = ({
  form,
  fields,
  check,
  changed,
  firstInputRef,
  save,
}: EditorFieldsProps): ReactNode => (
  <Stack gap={6}>
    <PageFields
      form={form}
      check={check}
      changed={changed}
      firstInputRef={firstInputRef}
    />
    <ContentFields form={form} fields={fields} prefix="" changed={changed} />
    <Cluster justify="end">{save}</Cluster>
  </Stack>
);
