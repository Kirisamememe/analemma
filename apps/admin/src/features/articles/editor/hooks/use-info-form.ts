import { useState } from "react";

import { useAppForm } from "@/components/forms";
import {
  createInfoFields,
  type InfoFormValues,
} from "@/features/articles/editor/logic/info-fields";
import {
  type ArticleContent,
  toArticleFields,
} from "@/features/articles/logic/article-content";

/** 開いた記事の、記事情報のフォームと、付け外しの操作に渡す欄を作る。 */
export const useInfoForm = (article: ArticleContent) => {
  const [{ title, slug, summary, ...held }] = useState(() =>
    toArticleFields(article),
  );

  const [defaultValues] = useState<InfoFormValues>(() => ({
    title,
    slug,
    summary,
  }));

  const form = useAppForm({ defaultValues });

  const [fields] = useState(() =>
    createInfoFields(
      {
        values: () => form.state.values,
        setTitle: (next) => {
          form.setFieldValue("title", next);
        },
      },
      held,
    ),
  );

  return { form, fields };
};
