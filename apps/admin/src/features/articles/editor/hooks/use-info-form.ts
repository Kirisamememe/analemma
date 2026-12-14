import { useState } from "react";

import { useAppForm } from "@/components/forms";
import type { FieldsSource } from "@/features/articles/editor/create-body-mount";
import {
  type ArticleContent,
  toArticleFields,
} from "@/features/articles/logic/article-content";

/** 開いた記事の、記事情報のフォームと、付け外しの操作に渡す欄を作る。 */
export const useInfoForm = (article: ArticleContent) => {
  const [defaultValues] = useState(() => toArticleFields(article));
  const form = useAppForm({ defaultValues });

  const [fields] = useState<FieldsSource>(() => ({
    read: () => form.state.values,
    writeTitle: (next) => {
      form.setFieldValue("title", next);
    },
  }));

  return { form, fields };
};
