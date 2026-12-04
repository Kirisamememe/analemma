import { memo, type ReactNode } from "react";

import { pageModuleSlug, pageModuleTitle } from "@analemma/contract";

import type { useEditorForm } from "../hooks/use-editor-form";

import { createFieldGuide } from "@/components/forms/logic/field-guide";
import { useLocale, useTranslate } from "@/i18n/use-translate";

type Editor = ReturnType<typeof useEditorForm>;

/** ページの slug とタイトルの欄に渡す値。 */
type PageFieldsProps = Pick<Editor, "form" | "check" | "changed"> & {
  /** 種類を選んで開いた直後か。 */
  picked: boolean;
};

const focusIfLost = (input: HTMLInputElement | null): void => {
  const active = document.activeElement;

  if (active === null || active === document.body) input?.focus(); // 押した種類のボタンが消え、focus の行き先が無いとき
};

const PageFieldsContent = ({
  form,
  check,
  changed,
  picked,
}: PageFieldsProps): ReactNode => {
  const t = useTranslate();
  const guide = createFieldGuide(t, useLocale());
  const slugRef = picked ? focusIfLost : undefined;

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
          inputRef={name === "slug" ? slugRef : undefined}
          isRequired
        />
      )}
    </form.AppField>
  ));
};

/** どの種類のページモジュールにもある、slug とタイトルの欄。 */
export const PageFields = memo(PageFieldsContent); // 保存中の切り替えで slug とタイトルの欄を描き直さない
