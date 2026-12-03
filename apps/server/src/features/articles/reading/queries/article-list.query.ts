import { EmptyFilter, type SQL, and, count, inArray, sql } from "drizzle-orm";

import type { ContractInputs, TagFilter } from "@analemma/contract";

import { article } from "@/db/schema/article";
import { articleTagsRelation } from "@/features/articles/queries/articles.query";
import type { DeliveryImageRow } from "@/features/images/queries/delivery-images.query";
import { matchTagFilter } from "@/features/tags/queries/tag-assignment.query";
import type { DatabaseExecutor } from "@/platform/database";

type ListInput = ContractInputs["admin"]["articles"]["list"];
type CountsInput = ContractInputs["admin"]["articles"]["counts"];

const LIST_STATUSES = ["published", "unpublished"] as const;

type ArticleTagTarget = TagFilter & {
  /** 絞り込む記事の ID の列。 */
  readonly ownerId?: typeof article.id;
};

const matchArticleTags = (
  db: DatabaseExecutor,
  { ownerId = article.id, ...filter }: ArticleTagTarget,
): SQL | undefined =>
  matchTagFilter(db, { ...filter, ownerId, resource: "article" });

const countMatching = (predicate: SQL | undefined) =>
  predicate === undefined
    ? count()
    : sql`count(*) filter (where ${predicate})`.mapWith(Number);

/** 指定したカバー画像の ID から、公開状態を問わず配信用の画像を1回の query でまとめて引く。 */
export const readCoverImages = async (
  db: DatabaseExecutor,
  coverImageIds: readonly (string | null)[],
): Promise<ReadonlyMap<string, readonly DeliveryImageRow[]>> => {
  const unique = [
    ...new Set(coverImageIds.filter((id): id is string => id !== null)),
  ];

  const rows =
    unique.length === 0
      ? []
      : await db.query.image.findMany({
          columns: { id: true },
          where: { id: { in: unique } },
          with: { deliveryImages: true },
        });

  return new Map(rows.map((row) => [row.id, row.deliveryImages]));
};

/** 下書きを除いた記事を、本文を除いてタグ付きで指定順に並べる。 */
export const listArticleRows = (db: DatabaseExecutor, input: ListInput) => {
  const statuses =
    input.statuses !== undefined && input.statuses.length > 0
      ? input.statuses
      : LIST_STATUSES;

  return db.query.article.findMany({
    columns: { body: false },
    where: {
      RAW: (table) =>
        and(
          inArray(table.status, [...statuses]),
          matchArticleTags(db, { ...input, ownerId: table.id }),
        ) ?? EmptyFilter,
    },
    orderBy: (table, { desc }) =>
      input.order === "published"
        ? [
            sql`${table.publishedAt} desc nulls last`,
            desc(table.datetime),
            desc(table.id),
          ]
        : [desc(table.datetime), desc(table.id)],
    with: { tags: articleTagsRelation },
  });
};

/** 下書きの記事を、更新日時の新しい順にタグ付きで並べる。 */
export const listDraftRows = (db: DatabaseExecutor) =>
  db.query.article.findMany({
    columns: {
      id: true,
      title: true,
      coverImageId: true,
      body: true,
      updatedAt: true,
    },
    where: { status: "draft" },
    orderBy: (table, { desc }) => [desc(table.updatedAt), desc(table.id)],
    with: { tags: articleTagsRelation },
  });

/** 記事全体でタグの条件ごとの件数を、公開状態別に数える。 */
export const countArticlesByStatus = (
  db: DatabaseExecutor,
  input: CountsInput,
) =>
  db
    .select({
      status: article.status,
      total: count(),
      untagged: countMatching(matchArticleTags(db, { tags: "untagged" })),
      any: countMatching(matchArticleTags(db, { ...input, match: "any" })),
      all: countMatching(matchArticleTags(db, { ...input, match: "all" })),
    })
    .from(article)
    .groupBy(article.status);
