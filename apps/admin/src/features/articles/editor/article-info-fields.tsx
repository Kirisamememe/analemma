import type { ReactNode } from "react";

import {
  articleSlug,
  articleSummaryText,
  articleTitle,
} from "@analemma/contract";

import type { useInfoForm } from "./hooks/use-info-form";

import { createFieldGuide } from "@/components/forms/logic/field-guide";
import { ImageField } from "@/components/images/image-field";
import { useLocale, useTranslate } from "@/i18n/use-translate";

/** 記事情報の項目に渡す値。 */
type Props = {
  /** 記事情報のフォーム。 */
  form: ReturnType<typeof useInfoForm>["form"];
  /** 欄の値が変わったことを受け取る。 */
  onChange: () => void;
  /** タイトルの欄の値を受け取る。 */
  onTitleChange: (title: string) => void;
};

/** 記事情報の欄に並べる、カバー・タイトル・slug・日時・概要の入力欄。 */
export const ArticleInfoFields = ({
  form,
  onChange,
  onTitleChange,
}: Props): ReactNode => {
  const t = useTranslate();
  const guide = createFieldGuide(t, useLocale());
  const changed = { onChange };
  const cover = t("articles.editor.fields.cover");

  return (
    <form.AppForm>
      <form.AppField listeners={changed} name="coverImageId">
        {(field) => (
          <ImageField
            label={cover}
            required={false}
            target={cover}
            value={field.state.value}
            onChange={field.handleChange}
          />
        )}
      </form.AppField>
      <form.AppField
        name="title"
        listeners={{
          onChange: ({ value }) => {
            onTitleChange(value);
          },
        }}
      >
        {(field) => (
          <field.TextField
            description={guide(articleTitle)}
            isRequired
            label={t("articles.editor.fields.title")}
            maxLength={articleTitle.maxLength ?? undefined}
          />
        )}
      </form.AppField>
      <form.AppField listeners={changed} name="slug">
        {(field) => (
          <field.TextField
            description={guide(articleSlug, {
              hint: t("articles.editor.guide.slug"),
            })}
            isRequired
            label={t("articles.editor.fields.slug")}
            maxLength={articleSlug.maxLength ?? undefined}
          />
        )}
      </form.AppField>
      <form.AppField listeners={changed} name="datetime">
        {(field) => (
          <field.DateTimeField
            isRequired
            label={t("articles.editor.fields.datetime")}
          />
        )}
      </form.AppField>
      <form.AppField listeners={changed} name="summary">
        {(field) => (
          <field.TextArea
            description={guide(articleSummaryText)}
            label={t("articles.editor.fields.summary")}
            maxLength={articleSummaryText.maxLength ?? undefined}
          />
        )}
      </form.AppField>
    </form.AppForm>
  );
};
