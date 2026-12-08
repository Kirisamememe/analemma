import { articleContent, draftArticleDetail } from "@analemma/contract";

import type { ArticleContent } from "@/features/articles/logic/article-content";
import type { ArticleDetail } from "@/features/articles/queries/article-query";

/** ブラウザに残す、公開中か非公開の記事の書きかけの形。 */
export const articleBackup = articleContent.extend(
  draftArticleDetail.pick({ id: true, updatedAt: true }).shape,
);

/** ブラウザに残した、記事の書きかけ。 */
export type ArticleBackup = ArticleContent &
  Pick<ArticleDetail, "id" | "updatedAt">;

/** 書きかけを残す、ブラウザの中の DB の表。 */
export const ARTICLE_BACKUPS = {
  name: "articleBackups",
  schema: articleBackup,
} as const;
