import { useState } from "react";

import { useAppForm, useServerErrorStore } from "@/components/forms";
import type { FieldsSource } from "@/features/articles/editor/create-body-mount";
import {
  type ArticleContent,
  toArticleFields,
} from "@/features/articles/logic/article-content";

/** 開いた記事の、記事情報のフォームと、付け外しの操作に渡す欄と、欄に出す誤りを作る。 */
export const useInfoForm = (article: ArticleContent) => {
  const [defaultValues] = useState(() => toArticleFields(article));
  const form = useAppForm({ defaultValues });
  const problems = useServerErrorStore();

  const [fields] = useState<FieldsSource>(() => ({
    read: () => form.state.values,
    writeTitle: (next) => {
      problems.clearFor("title"); // 欄を閉じている間に本文で直しても、誤りを消す
      form.setFieldValue("title", next);
    },
  }));

  return { form, fields, problems };
};
