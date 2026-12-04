import type { ReactNode } from "react";

import { pageModuleSlug, pageModuleTitle } from "@analemma/contract";

import type { useEditorForm } from "../hooks/use-editor-form";

import { createFieldGuide } from "@/components/forms/logic/field-guide";
import { useLocale, useTranslate } from "@/i18n/use-translate";

type Editor = ReturnType<typeof useEditorForm>;

/** ページの slug とタイトルの欄に渡す値。 */
type PageFieldsProps = Pick<Editor, "form" | "check" | "changed"> & {
  /** 先頭の入力欄の要素を受け取る ref callback。 */
  firstInputRef?: ((input: HTMLInputElement | null) => void) | undefined;
};

/** どの種類のページモジュールにもある、slug とタイトルの欄。 */
export const PageFields = ({
  form,
  check,
  changed,
  firstInputRef,
}: PageFieldsProps): ReactNode => {
  const t = useTranslate();
  const guide = createFieldGuide(t, useLocale());

  return (["slug", "title"] as const).map((name) => (
    <form.AppField
      key={name}
      name={name}
      validators={{ onBlur: check(name) }}
      listeners={{
        onChange: () => {
          changed(name);
        },
      }}
    >
      {(field) => (
        <field.TextField
          label={t(
            name === "slug"
              ? "pageModuleEditor.slug"
              : "pageModuleEditor.title",
          )}
          description={
            name === "slug"
              ? guide(pageModuleSlug, {
                  hint: t("pageModuleEditor.guide.slug"),
                })
              : guide(pageModuleTitle)
          }
          inputRef={name === "slug" ? firstInputRef : undefined}
          isRequired
        />
      )}
    </form.AppField>
  ));
};
