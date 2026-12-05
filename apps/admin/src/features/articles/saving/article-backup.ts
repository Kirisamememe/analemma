import { articleContent, draftArticleDetail } from "@analemma/contract";

/** ブラウザに残す、公開中か非公開の記事の書きかけの形。 */
export const articleBackup = articleContent.extend(
  draftArticleDetail.pick({ id: true, updatedAt: true }).shape,
);
