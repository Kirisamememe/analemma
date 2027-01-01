import { asc, count, eq } from "drizzle-orm";

import type { ContractInputs } from "@analemma/contract";

import { image } from "@/db/schema/image";
import { imageTagAssignment } from "@/db/schema/image-tags";
import { matchImageScope } from "@/features/images/reading/queries/image-list.query";
import type { DatabaseExecutor } from "@/platform/database";

/** 数える範囲の画像を、付いているタグごとに数える。 */
export const countImagesByTag = (
  db: DatabaseExecutor,
  input: ContractInputs["admin"]["images"]["counts"],
) =>
  db
    .select({ tagId: imageTagAssignment.tagId, count: count() })
    .from(imageTagAssignment)
    .innerJoin(image, eq(image.id, imageTagAssignment.imageId))
    .where(matchImageScope(input))
    .groupBy(imageTagAssignment.tagId)
    .orderBy(asc(imageTagAssignment.tagId));
