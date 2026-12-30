import { desc, eq, sql } from "drizzle-orm";

import { deliveryImage } from "@/db/schema/delivery-image";
import { imageTagAssignment } from "@/db/schema/image-tags";
import { tag } from "@/db/schema/tag";
import {
  countAssigned,
  orderTags,
} from "@/features/tags/queries/tag-order.query";
import type { DatabaseExecutor } from "@/platform/database";

/** タグごとの画像の使用枚数とサムネイルの行。 */
export type TagUsageRow = Awaited<ReturnType<typeof listTagUsageRows>>[number];

/** タグを並べる順に、使用枚数と、配信用の画像がある新しい2枚の最小幅を読む。 */
export const listTagUsageRows = (db: DatabaseExecutor) => {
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
    .where(eq(imageTagAssignment.tagId, tag.id))
    .orderBy(desc(imageTagAssignment.imageId))
    .limit(2)
    .as("recent");

  return db
    .select({
      id: tag.id,
      name: tag.name,
      pinnedPosition: tag.pinnedPosition,
      imageCount: countAssigned("images", tag.id),
      imageId: recent.imageId,
      width: recent.width,
    })
    .from(tag)
    .leftJoinLateral(recent, sql`true`)
    .orderBy(...orderTags(tag, "images"), desc(recent.imageId));
};
