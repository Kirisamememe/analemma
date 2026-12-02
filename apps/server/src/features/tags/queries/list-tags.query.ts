import { desc, eq, sql } from "drizzle-orm";

import { deliveryImage } from "@/db/schema/delivery-image";
import { imageTagAssignment } from "@/db/schema/image-tags";
import { tag } from "@/db/schema/tag";
import {
  imageCountOf,
  imageTagOrder,
} from "@/features/tags/queries/tag-order.query";
import type { DatabaseExecutor } from "@/platform/database";

/** タグの一覧の行。 */
export type TagListRow = Awaited<ReturnType<typeof listTagRows>>[number];

/** タグを並べる順に、使用枚数と、配信用の画像がある新しい2枚の最小幅を読む。 */
export const listTagRows = (db: DatabaseExecutor) => {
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
      imageCount: imageCountOf(tag.id),
      imageId: recent.imageId,
      width: recent.width,
    })
    .from(tag)
    .leftJoinLateral(recent, sql`true`)
    .orderBy(...imageTagOrder(tag), desc(recent.imageId));
};
