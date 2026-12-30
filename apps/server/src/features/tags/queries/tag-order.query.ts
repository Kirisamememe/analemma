import { type AnyColumn, type SQL, asc, eq, sql } from "drizzle-orm";
import type { AnyPgColumn, PgTable } from "drizzle-orm/pg-core";

import {
  type TagMaterial,
  type TagScope,
  tagMaterial,
} from "@analemma/contract";

import { articleTagAssignment } from "@/db/schema/article";
import { imageTagAssignment } from "@/db/schema/image-tags";

/** 並べるタグの列。 */
export type TagOrderColumns = Readonly<
  Record<"id" | "pinnedPosition", AnyColumn>
>;

/** 素材とタグの関連の表。 */
export const TAG_ASSIGNMENTS = {
  images: imageTagAssignment,
  articles: articleTagAssignment,
} as const satisfies Record<
  TagMaterial,
  PgTable & Record<"tagId", AnyPgColumn>
>;

/** タグを付けた素材の件数。 */
export const countAssigned = (
  material: TagMaterial,
  id: AnyColumn,
): SQL<number> => {
  const table = TAG_ASSIGNMENTS[material];

  return sql`(select count(*) from ${table} where ${eq(table.tagId, id)})`.mapWith(
    Number,
  );
};

/** 固定タグを先に、普通のタグを素材に付けた件数の合計の多い順に並べる順。 */
export const orderTags = (
  { id, pinnedPosition }: TagOrderColumns,
  scope: TagScope,
): SQL[] => {
  const materials = scope === "all" ? tagMaterial.options : [scope];

  const total = sql.join(
    materials.map((material) => countAssigned(material, id)),
    sql` + `,
  );

  return [
    sql`${pinnedPosition} asc nulls last`,
    sql`case when ${pinnedPosition} is null then ${total} end desc`,
    asc(id),
  ];
};
