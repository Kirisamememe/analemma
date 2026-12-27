import { defineKind } from "../define-kind/define-kind";
import { articleCollection, longText, optional } from "../define-kind/fields";

/** 説明と、固定タグで集めた記事を並べる、ページモジュールの種類「記事一覧」。 */
export const articleList = defineKind({
  name: "article-list",
  label: "記事一覧",
  fields: {
    description: optional(longText({ label: "説明" })),
    articles: articleCollection({ label: "記事" }),
  },
});
