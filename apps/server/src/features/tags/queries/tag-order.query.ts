import { type AnyColumn, type SQL, asc, sql } from "drizzle-orm";

import { articleTagAssignment } from "@/db/schema/article";
import { imageTagAssignment } from "@/db/schema/image-tags";

type TagColumns = Readonly<Record<"id" | "pinnedPosition", AnyColumn>>;

/** タグを付けた画像の件数。 */
export const imageCountOf = (id: AnyColumn) =>
  sql<number>`(select count(*) from ${imageTagAssignment} where ${imageTagAssignment.tagId} = ${id})`.mapWith(
    Number,
  );

/** タグを付けた記事の件数。 */
export const articleCountOf = (id: AnyColumn) =>
  sql<number>`(select count(*) from ${articleTagAssignment} where ${articleTagAssignment.tagId} = ${id})`.mapWith(
    Number,
  );

/** タグの一覧と、画像に付いたタグを並べる順。 */
export const imageTagOrder = ({ id, pinnedPosition }: TagColumns): SQL[] => [
  sql`${pinnedPosition} asc nulls last`,
  sql`case when ${pinnedPosition} is null then ${imageCountOf(id)} end desc`,
  asc(id),
];

/** 記事に付いたタグを並べる順。 */
export const articleTagOrder = ({ id, pinnedPosition }: TagColumns): SQL[] => [
  sql`${pinnedPosition} asc nulls last`,
  sql`case when ${pinnedPosition} is null then ${articleCountOf(id)} end desc`,
  asc(id),
];
