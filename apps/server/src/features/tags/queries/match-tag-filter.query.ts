import {
  type SQL,
  and,
  count,
  eq,
  exists,
  inArray,
  notExists,
} from "drizzle-orm";
import type { AnyPgColumn, PgTable } from "drizzle-orm/pg-core";

import type { TagFilter } from "@analemma/contract";

import type { DatabaseExecutor } from "@/platform/database";

type TagFilterTarget = TagFilter & {
  /** 素材とタグの関連のテーブル。 */
  readonly table: PgTable;
  /** 関連のテーブルの、素材の ID の列。 */
  readonly itemId: AnyPgColumn;
  /** 関連のテーブルの、タグの ID の列。 */
  readonly tagId: AnyPgColumn;
  /** 絞り込む対象の、素材の ID の列。 */
  readonly ownerId: AnyPgColumn;
};

/** タグの絞り込み条件に合う素材を選ぶ SQL の条件。 */
export const matchTagFilter = (
  db: DatabaseExecutor,
  { itemId, match, ownerId, table, tagId, tags }: TagFilterTarget,
): SQL | undefined => {
  if (tags === undefined || tags.length === 0) return undefined;

  const assigned = db.select({ id: itemId }).from(table);
  const sameItem = eq(itemId, ownerId);

  if (tags === "untagged") return notExists(assigned.where(sameItem));

  const selected = assigned.where(and(sameItem, inArray(tagId, tags)));

  return match === "all" && tags.length > 1
    ? exists(selected.groupBy(itemId).having(eq(count(), tags.length)))
    : exists(selected);
};
