import { inArray } from "drizzle-orm";

import { articleTagsRelation } from "@/features/articles/queries/articles.query";
import type { DeliveryImageRow } from "@/features/images/queries/delivery-images.query";
import type { DatabaseExecutor } from "@/platform/database";

const LIST_STATUSES = ["published", "unpublished"] as const;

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

/** 下書きを除いた記事の全件を、本文を除いて日時の新しい順にタグ付きで並べる。 */
export const listArticleRows = (db: DatabaseExecutor) =>
  db.query.article.findMany({
    columns: { body: false },
    where: {
      RAW: (table) => inArray(table.status, [...LIST_STATUSES]),
    },
    orderBy: (table, { desc }) => [desc(table.datetime), desc(table.id)],
    with: { tags: articleTagsRelation },
  });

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
