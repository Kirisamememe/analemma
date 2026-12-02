import { EmptyFilter, type SQL, and, isNotNull, not } from "drizzle-orm";

import type { ContractInputs } from "@analemma/contract";

import { article } from "@/db/schema/article";
import { matchTagFilter } from "@/features/tags/queries/tag-assignment.query";
import { articleTagOrder } from "@/features/tags/queries/tag-order.query";
import type { DatabaseExecutor } from "@/platform/database";

type ListInput = ContractInputs["admin"]["articles"]["list"];

/** 記事の行。 */
export type ArticleRow = typeof article.$inferSelect;

/** 一覧に出す、本文を除いた記事の行。 */
export type ArticleSummaryRow = Omit<ArticleRow, "body">;

/** 公開状態を決める、記事の列。 */
export type PublishState = Pick<ArticleRow, "publishedAt">;

const articleTagsRelation = {
  columns: { id: true, name: true },
  orderBy: articleTagOrder,
} as const;

/** 記事を、公開サイトに見せてよいかを決める。 */
export const isPublished = ({ publishedAt }: PublishState): boolean =>
  publishedAt !== null;

/** 公開サイトに見せてよい記事だけを選ぶ、SQL の条件。 */
export const matchPublished = (
  target: Pick<typeof article, "publishedAt"> = article,
): SQL => isNotNull(target.publishedAt);

/** 記事の一覧の形で返すための、本文を除いた記事の列。 */
export const articleSummaryColumns = {
  id: article.id,
  slug: article.slug,
  title: article.title,
  date: article.date,
  coverImageId: article.coverImageId,
  summary: article.summary,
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

/** 条件に合う記事を、本文を除いて日付の新しい順にタグ付きで並べる。 */
export const listArticles = (db: DatabaseExecutor, input: ListInput) =>
  db.query.article.findMany({
    columns: { body: false },
    where: {
      RAW: (table) =>
        and(
          input.published === undefined
            ? undefined
            : input.published
              ? matchPublished(table)
              : not(matchPublished(table)),
          matchTagFilter(db, {
            ...input,
            ownerId: table.id,
            resource: "article",
          }),
        ) ?? EmptyFilter,
    },
    orderBy: (table, { desc }) => [desc(table.date), desc(table.id)],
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
