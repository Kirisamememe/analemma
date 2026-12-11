import { useState } from "react";

import { useAppForm } from "@/components/forms";
import type { FieldsSource } from "@/features/articles/editor/create-body-mount";
import {
  type ArticleContent,
  type ArticleFields,
  toArticleFields,
} from "@/features/articles/logic/article-content";

/** 記事情報の欄のうち、フォームで入れる項目。 */
type InfoFormValues = Pick<
  ArticleFields,
  "title" | "slug" | "datetime" | "summary"
>;

/** 開いた記事の、記事情報のフォームと、付け外しの操作に渡す欄を作る。 */
export const useInfoForm = (article: ArticleContent) => {
  const [{ title, slug, datetime, summary, ...held }] = useState(() =>
    toArticleFields(article),
  );

  const [defaultValues] = useState<InfoFormValues>(() => ({
    title,
    slug,
    datetime,
    summary,
  }));

  const form = useAppForm({ defaultValues });

  const [fields] = useState<FieldsSource>(() => ({
    read: () => ({ ...held, ...form.state.values }), // まだ欄の無い項目は、開いたときの値をそのまま送る
    writeTitle: (next) => {
      form.setFieldValue("title", next);
    },
  }));

  return { form, fields };
};
