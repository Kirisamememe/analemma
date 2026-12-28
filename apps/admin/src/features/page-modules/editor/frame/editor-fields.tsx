import type { ReactNode } from "react";

import { VStack } from "@analemma/ui/layout";

import { FormPart } from "../../ui/editor/form-part";
import { ContentFields } from "../content-fields";
import type { useEditorForm } from "../hooks/use-editor-form";
import { PageFields } from "./page-fields";

import { useTranslate } from "@/i18n/use-translate";

type Editor = ReturnType<typeof useEditorForm>;

/** フォームの欄の並びに渡す値。 */
type Props = Pick<Editor, "form" | "base" | "check" | "changed"> & {
  /** 種類のラベル。 */
  kindLabel: string;
  /** 先頭の入力欄の要素を受け取る ref callback。 */
  firstInputRef?: ((input: HTMLInputElement | null) => void) | undefined;
  /** 固定タグを管理する画面の行き先。 */
  manageTagsHref: string;
};

/** どの種類にもあるメタデータの欄と、種類の定義のフィールドを、見出しで分けて並べる。 */
export const EditorFields = ({
  form,
  base: { fields },
  check,
  changed,
  kindLabel,
  firstInputRef,
  manageTagsHref,
}: Props): ReactNode => {
  const t = useTranslate();

  return (
    <VStack gap={12}>
      <FormPart title={t("pageModuleEditor.metadata")}>
        <PageFields
          form={form}
          check={check}
          changed={changed}
          firstInputRef={firstInputRef}
        />
      </FormPart>
      {fields.length > 0 && (
        <FormPart title={t("pageModuleEditor.kindFields", { kind: kindLabel })}>
          <ContentFields
            form={form}
            fields={fields}
            prefix=""
            changed={changed}
            manageTagsHref={manageTagsHref}
          />
        </FormPart>
      )}
    </VStack>
  );
};
