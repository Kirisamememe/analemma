import { type AnyColumn, type SQL, and, eq, sql } from "drizzle-orm";

import { imageTagAssignment } from "@/db/schema/image-tags";
import {
  type TagOrderColumns,
  orderTags,
} from "@/features/tags/queries/tag-order.query";

/** タグを付けた画像の件数。 */
export const imageCountOf = (id: AnyColumn, scope?: SQL) =>
  sql<number>`(select count(*) from ${imageTagAssignment} where ${and(eq(imageTagAssignment.tagId, id), scope)})`.mapWith(
    Number,
  );

/** タグの一覧と、画像に付いたタグを並べる順。 */
export const imageTagOrder = (columns: TagOrderColumns, scope?: SQL): SQL[] =>
  orderTags(columns, imageCountOf(columns.id, scope));
