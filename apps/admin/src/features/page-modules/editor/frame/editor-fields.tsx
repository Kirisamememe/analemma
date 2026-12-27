import type { ReactNode } from "react";

import { HStack, VStack } from "@analemma/ui/layout";

import { ContentFields } from "../content-fields";
import type { useEditorForm } from "../hooks/use-editor-form";
import { PageFields } from "./page-fields";

type Editor = ReturnType<typeof useEditorForm>;

/** フォームの欄の並びに渡す値。 */
type Props = Pick<Editor, "form" | "fields" | "check" | "changed"> & {
  /** 先頭の入力欄の要素を受け取る ref callback。 */
  firstInputRef?: ((input: HTMLInputElement | null) => void) | undefined;
  /** 固定タグを管理する画面の行き先。 */
  manageTagsHref: string;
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
  manageTagsHref,
  save,
}: Props): ReactNode => (
  <VStack gap={6}>
    <PageFields
      form={form}
      check={check}
      changed={changed}
      firstInputRef={firstInputRef}
    />
    <ContentFields
      form={form}
      fields={fields}
      prefix=""
      changed={changed}
      manageTagsHref={manageTagsHref}
    />
    <HStack justify="end">{save}</HStack>
  </VStack>
);
