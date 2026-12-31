/** 記事の一覧を読むすべての query に共通の、キーの prefix。 */
export const ARTICLE_LISTS_KEY = ["admin", "articles", "list"] as const;

/** 公開中・非公開の記事と、下書きの一覧の query のキー。 */
export const ALL_ARTICLES_KEY = [...ARTICLE_LISTS_KEY, "all"] as const;

/** 下書きを除いた記事の一覧の query のキー。 */
export const LISTED_ARTICLES_KEY = [...ARTICLE_LISTS_KEY, "listed"] as const;
