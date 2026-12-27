import { type AnyColumn, type SQL, asc, sql } from "drizzle-orm";

/** 並べるタグの列。 */
export type TagOrderColumns = Readonly<
  Record<"id" | "pinnedPosition", AnyColumn>
>;

/** 固定タグを先に、普通のタグを素材の件数の多い順に並べる順。 */
export const orderTags = (
  { id, pinnedPosition }: TagOrderColumns,
  count: SQL,
): SQL[] => [
  sql`${pinnedPosition} asc nulls last`,
  sql`case when ${pinnedPosition} is null then ${count} end desc`,
  asc(id),
];
