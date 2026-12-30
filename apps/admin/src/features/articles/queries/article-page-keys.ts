import { ALL_ARTICLES_KEY } from "@/queries/article-list-keys";
import { tagsKey } from "@/queries/tags-query";

/** 記事の一覧の画面が読む、記事と下書き・タグの query のキー。 */
export const ARTICLE_PAGE_KEYS = [
  ALL_ARTICLES_KEY,
  tagsKey("articles"),
] as const;
