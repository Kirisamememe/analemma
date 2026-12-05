import { draftArticleDetail } from "@analemma/contract";

/** ブラウザに残す、公開中か非公開の記事の書きかけの形。 */
export const articleBackup = draftArticleDetail.pick({
  id: true,
  updatedAt: true,
  slug: true,
  title: true,
  datetime: true,
  coverImageId: true,
  summary: true,
  tags: true,
  body: true,
});
