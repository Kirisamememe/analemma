import { type SQL, eq } from "drizzle-orm";

import { article } from "@/db/schema/article";
import { articleTagOrder } from "@/features/tags/queries/tag-order.query";
import type { DatabaseExecutor } from "@/platform/database";

/** 記事の行。 */
export type ArticleRow = typeof article.$inferSelect;

/** 一覧に出す、本文を除いた記事の行。 */
export type ArticleSummaryRow = Omit<ArticleRow, "body">;

/** 公開状態を決める、記事の列。 */
export type PublishState = Pick<ArticleRow, "status">;

/** 記事に付けたタグを記事での並び順で読む relation の設定。 */
export const articleTagsRelation = {
  columns: { id: true, name: true },
  orderBy: articleTagOrder,
} as const;

/** 記事を、公開サイトに見せてよいかを決める。 */
export const isPublished = ({ status }: PublishState): boolean =>
  status === "published";

/** 公開サイトに見せてよい記事だけを選ぶ、SQL の条件。 */
export const matchPublished = (
  target: Pick<typeof article, "status"> = article,
): SQL => eq(target.status, "published");

/** 記事の一覧の形で返すための、本文を除いた記事の列。 */
export const articleSummaryColumns = {
  id: article.id,
  slug: article.slug,
  title: article.title,
  datetime: article.datetime,
  coverImageId: article.coverImageId,
  summary: article.summary,
  status: article.status,
  publishedAt: article.publishedAt,
  createdAt: article.createdAt,
  updatedAt: article.updatedAt,
};

/** ID で記事の行と、記事での並び順のタグを引く。 */
export const findArticle = (db: DatabaseExecutor, id: string) =>
  db.query.article.findFirst({
    where: { id },
    with: { tags: articleTagsRelation },
  });

/** 指定した記事の、記事での並び順のタグを読む。 */
export const readArticleTags = async (db: DatabaseExecutor, id: string) => {
  const row = await db.query.article.findFirst({
    columns: { id: true },
    where: { id },
    with: { tags: articleTagsRelation },
  });

  return row?.tags ?? [];
};
