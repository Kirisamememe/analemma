import { and, desc, eq, inArray, sql } from "drizzle-orm";

import type { ContractInputs } from "@analemma/contract";

import { deliveryImage } from "@/db/schema/delivery-image";
import { image } from "@/db/schema/image";
import { imageTagAssignment } from "@/db/schema/image-tags";
import { tag } from "@/db/schema/tag";
import {
  imageCountOf,
  imageTagOrder,
} from "@/features/images/queries/image-tag-order.query";
import { matchImageScope } from "@/features/images/reading/queries/image-list.query";
import type { DatabaseExecutor } from "@/platform/database";

/** タグごとの画像の使用枚数とサムネイルの行。 */
export type TagUsageRow = Awaited<ReturnType<typeof listTagUsageRows>>[number];

/** タグを並べる順に、使用枚数と、配信用の画像がある新しい2枚の最小幅を読む。 */
export const listTagUsageRows = (
  db: DatabaseExecutor,
  input: ContractInputs["admin"]["tags"]["list"] = {},
) => {
  const inScope = matchImageScope(input);

  const scope =
    inScope &&
    inArray(
      imageTagAssignment.imageId,
      db.select({ id: image.id }).from(image).where(inScope),
    );

  const smallest = db
    .select({ width: deliveryImage.width })
    .from(deliveryImage)
    .where(eq(deliveryImage.imageId, imageTagAssignment.imageId))
    .orderBy(deliveryImage.width)
    .limit(1)
    .as("smallest");

  const recent = db
    .select({ imageId: imageTagAssignment.imageId, width: smallest.width })
    .from(imageTagAssignment)
    .innerJoinLateral(smallest, sql`true`)
    .where(and(eq(imageTagAssignment.tagId, tag.id), scope))
    .orderBy(desc(imageTagAssignment.imageId))
    .limit(2)
    .as("recent");

  return db
    .select({
      id: tag.id,
      name: tag.name,
      pinnedPosition: tag.pinnedPosition,
      imageCount: imageCountOf(tag.id, scope),
      imageId: recent.imageId,
      width: recent.width,
    })
    .from(tag)
    .leftJoinLateral(recent, sql`true`)
    .orderBy(...imageTagOrder(tag, scope), desc(recent.imageId));
};
