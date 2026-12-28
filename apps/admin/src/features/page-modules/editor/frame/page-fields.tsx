import type { ReactNode } from "react";

import { pageModuleSlug, pageModuleTitle } from "@analemma/contract";

import { FieldAnchor } from "../../ui/editor/field-anchor";
import type { useEditorForm } from "../hooks/use-editor-form";
import { fieldAnchorId } from "../logic/field-anchor";

import { createFieldGuide } from "@/components/forms/logic/field-guide";
import { useLocale, useTranslate } from "@/i18n/use-translate";

type Editor = ReturnType<typeof useEditorForm>;

/** ページの slug とタイトルの欄に渡す値。 */
type Props = Pick<Editor, "form" | "check" | "changed"> & {
  /** 先頭の入力欄の要素を受け取る ref callback。 */
  firstInputRef?: ((input: HTMLInputElement | null) => void) | undefined;
};

/** どの種類のページモジュールにもある、slug とタイトルの欄。 */
export const PageFields = ({
  form,
  check,
  changed,
  firstInputRef,
}: Props): ReactNode => {
  const t = useTranslate();
  const guide = createFieldGuide(t, useLocale());

  return (["slug", "title"] as const).map((name) => (
    <FieldAnchor id={fieldAnchorId(name)} key={name}>
      <form.AppField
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
            placeholder={t(
              name === "slug"
                ? "pageModuleEditor.slugPlaceholder"
                : "pageModuleEditor.titlePlaceholder",
            )}
            isRequired
          />
        )}
      </form.AppField>
    </FieldAnchor>
  ));
};
