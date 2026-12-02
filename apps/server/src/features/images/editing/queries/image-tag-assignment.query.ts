import { and, eq } from "drizzle-orm";

import type { ContractInputs } from "@analemma/contract";

import { imageTagAssignment } from "@/db/schema/image-tags";
import { tag } from "@/db/schema/tag";
import { lockImage } from "@/features/images/queries/images.query";
import type { DatabaseExecutor } from "@/platform/database";

type TagChange = ContractInputs["admin"]["images"]["addTag"] & {
  /** タグを付けるか外すか。 */
  readonly change: "add" | "remove";
};

/** 画像とタグの削除を待たせて、両方があれば付け外しを行う。 */
export const changeImageTag = async (
  tx: DatabaseExecutor,
  { id, tagId, change }: TagChange,
) => {
  if (!(await lockImage(tx, id))) return false;

  const [existing] = await tx
    .select({ id: tag.id })
    .from(tag)
    .where(eq(tag.id, tagId))
    .for("key share");

  if (!existing) return false;

  if (change === "add") {
    await tx
      .insert(imageTagAssignment)
      .values({ imageId: id, tagId })
      .onConflictDoNothing();
  } else {
    await tx
      .delete(imageTagAssignment)
      .where(
        and(
          eq(imageTagAssignment.imageId, id),
          eq(imageTagAssignment.tagId, tagId),
        ),
      );
  }

  return true;
};
