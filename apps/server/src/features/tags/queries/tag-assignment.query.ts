import {
  type AnyColumn,
  type SQL,
  and,
  count,
  eq,
  exists,
  inArray,
  notExists,
} from "drizzle-orm";

import type { TagFilter } from "@analemma/contract";

import { articleTagAssignment } from "@/db/schema/article";
import { imageTagAssignment } from "@/db/schema/image-tags";
import { tag } from "@/db/schema/tag";
import type { DatabaseExecutor } from "@/platform/database";

type TaggedResource = "image" | "article";

type TagFilterTarget = TagFilter & {
  /** 絞り込む対象の素材の種類。 */
  readonly resource: TaggedResource;
  /** 絞り込む対象の、素材の ID の列。 */
  readonly ownerId: AnyColumn;
};

type TagAssignmentChange = {
  /** 対象の素材の種類。 */
  readonly resource: TaggedResource;
  /** 素材の行をロックし、存在するかを返す関数。 */
  readonly lockItem: (tx: DatabaseExecutor, id: string) => Promise<boolean>;
  /** 対象の素材の ID。 */
  readonly id: string;
  /** 付け外しするタグの ID。 */
  readonly tagId: string;
  /** タグを付けるか外すか。 */
  readonly change: "add" | "remove";
};

const assignmentOf = (resource: TaggedResource) =>
  resource === "image"
    ? {
        table: imageTagAssignment,
        itemId: imageTagAssignment.imageId,
        tagId: imageTagAssignment.tagId,
      }
    : {
        table: articleTagAssignment,
        itemId: articleTagAssignment.articleId,
        tagId: articleTagAssignment.tagId,
      };

/** タグの絞り込み条件に合う素材を選ぶ SQL の条件。 */
export const matchTagFilter = (
  db: DatabaseExecutor,
  { match, ownerId, resource, tags }: TagFilterTarget,
): SQL | undefined => {
  if (tags === undefined || tags.length === 0) return undefined;

  const { itemId, table, tagId } = assignmentOf(resource);
  const assigned = db.select({ id: itemId }).from(table);
  const sameItem = eq(itemId, ownerId);

  if (tags === "untagged") return notExists(assigned.where(sameItem));

  const selected = assigned.where(and(sameItem, inArray(tagId, tags)));

  return match === "all" && tags.length > 1
    ? exists(selected.groupBy(itemId).having(eq(count(), tags.length)))
    : exists(selected);
};

/** 素材とタグの削除を待たせて、両方があれば付け外しを行う。 */
export const changeTagAssignment = async (
  tx: DatabaseExecutor,
  { change, id, lockItem, resource, tagId }: TagAssignmentChange,
): Promise<boolean> => {
  if (!(await lockItem(tx, id))) return false;

  const [existing] = await tx
    .select({ id: tag.id })
    .from(tag)
    .where(eq(tag.id, tagId))
    .for("key share");

  if (!existing) return false;

  if (change === "add") {
    await (resource === "image"
      ? tx
          .insert(imageTagAssignment)
          .values({ imageId: id, tagId })
          .onConflictDoNothing()
      : tx
          .insert(articleTagAssignment)
          .values({ articleId: id, tagId })
          .onConflictDoNothing());
  } else {
    const { itemId, table, tagId: tagIdColumn } = assignmentOf(resource);

    await tx.delete(table).where(and(eq(itemId, id), eq(tagIdColumn, tagId)));
  }

  return true;
};
