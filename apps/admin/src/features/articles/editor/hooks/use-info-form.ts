import { useState } from "react";

import {
  useAppForm,
  useServerErrorStore,
  useUncommittedInputStore,
} from "@/components/forms";
import type { FieldsSource } from "@/features/articles/editor/create-body-mount";
import {
  type ArticleContent,
  toArticleFields,
} from "@/features/articles/logic/article-content";

/** 開いた記事の、記事情報のフォームと、付け外しの操作に渡す欄と、欄に出す誤りと、入力の途中かどうかを作る。 */
export const useInfoForm = (article: ArticleContent) => {
  const [defaultValues] = useState(() => toArticleFields(article));
  const form = useAppForm({ defaultValues });
  const problems = useServerErrorStore();
  const uncommittedInputs = useUncommittedInputStore();

  const [fields] = useState<FieldsSource>(() => ({
    read: () => {
      const { values } = form.state;

      return uncommittedInputs.has("datetime")
        ? { ...values, datetime: null } // 消している途中の値(西暦2年など)を、保存も公開もしない
        : values;
    },
    writeTitle: (next) => {
      problems.clearFor("title"); // 欄を閉じている間に本文で直しても、誤りを消す
      form.setFieldValue("title", next);
    },
  }));

  const [dropPartialDatetime] = useState(() => (anchor: Element | null) => {
    if (anchor === null) return;

    return () => {
      if (uncommittedInputs.has("datetime")) {
        form.setFieldValue("datetime", null); // 消している途中の値(西暦2年など)を残さない
      }
    };
  }); // 描き直しでは外さず、欄が外れるときにだけ流す

  return { form, fields, problems, uncommittedInputs, dropPartialDatetime };
};
