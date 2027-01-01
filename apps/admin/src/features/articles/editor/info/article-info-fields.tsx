import type { ReactNode } from "react";

import {
  articleSlug,
  articleSummaryText,
  articleTitle,
} from "@analemma/contract";

import type { useInfoForm } from "../hooks/use-info-form";

import {
  FieldsScope,
  type ServerErrorStore,
  type UncommittedInputStore,
} from "@/components/forms";
import { createFieldGuide } from "@/components/forms/logic/field-guide";
import { ImageField } from "@/components/images/image-field";
import { useLocale, useTranslate } from "@/i18n/use-translate";

/** 記事情報の入力欄に渡す値。 */
type Props = {
  /** 記事情報のフォーム。 */
  form: ReturnType<typeof useInfoForm>["form"];
  /** 「更新」で止まった欄のエラー。 */
  problems: ServerErrorStore;
  /** 日時の入力の途中かどうか。 */
  uncommittedInputs: UncommittedInputStore;
  /** 欄の値が変わったことを受け取る。 */
  onChange: () => void;
  /** タイトルの欄の値を受け取る。 */
  onTitleChange: (title: string) => void;
};

/** 記事情報の欄に並べる、カバー・タイトル・slug・日時・概要の入力欄。 */
export const ArticleInfoFields = ({
  form,
  problems,
  uncommittedInputs,
  onChange,
  onTitleChange,
}: Props): ReactNode => {
  const t = useTranslate();
  const guide = createFieldGuide(t, useLocale());

  const changed = (name: string) => ({
    onChange: () => {
      problems.clearFor(name); // 直し始めた欄のエラーは消す
      onChange();
    },
  });

  const dropPartialDatetime = () => {
    if (!uncommittedInputs.has("datetime")) return;

    form.setFieldValue("datetime", null); // 消している途中の値(西暦2年など)を残さない
    changed("datetime").onChange(); // 外れた欄の値を変えても、欄の onChange は呼ばれない
  };

  const cover = t("articles.editor.fields.cover");

  return (
    <form.AppForm>
      <FieldsScope
        serverErrors={problems}
        uncommittedInputs={uncommittedInputs}
      >
        <form.AppField listeners={changed("coverImageId")} name="coverImageId">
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
              problems.clearFor("title");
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
        <form.AppField listeners={changed("slug")} name="slug">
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
        <form.AppField
          name="datetime"
          listeners={{
            ...changed("datetime"),
            onUnmount: dropPartialDatetime,
          }}
        >
          {(field) => (
            <field.DateTimeField
              isRequired
              label={t("articles.editor.fields.datetime")}
            />
          )}
        </form.AppField>
        <form.AppField listeners={changed("summary")} name="summary">
          {(field) => (
            <field.TextArea
              description={guide(articleSummaryText)}
              label={t("articles.editor.fields.summary")}
              maxLength={articleSummaryText.maxLength ?? undefined}
            />
          )}
        </form.AppField>
      </FieldsScope>
    </form.AppForm>
  );
};
