import { articleContent, draftArticleDetail } from "@analemma/contract";

/** ブラウザに残す、公開中か非公開の記事の書きかけの形。 */
export const articleBackup = articleContent.extend(
  draftArticleDetail.pick({ id: true, updatedAt: true }).shape,
);

/** ブラウザに残した、記事の書きかけ。 */
export type ArticleBackup = ReturnType<typeof articleBackup.parse>;

/** 書きかけを残す、ブラウザの中の DB の表。 */
export const ARTICLE_BACKUPS = {
  name: "articleBackups",
  schema: articleBackup,
} as const;
