import { defineRelations } from "drizzle-orm";

import { deliveryImage } from "@/db/schema/delivery-image";
import { image } from "@/db/schema/image";
import { imageTagAssignment } from "@/db/schema/image-tags";
import { tag } from "@/db/schema/tag";

/** 管理画面の画像と、その配信用の画像・タグの関係。 */
export const imageRelations = defineRelations(
  { image, deliveryImage, tag, imageTagAssignment },
  (r) => ({
    image: {
      deliveryImages: r.many.deliveryImage({
        from: r.image.id,
        to: r.deliveryImage.imageId,
      }),
      tags: r.many.tag({
        from: r.image.id.through(r.imageTagAssignment.imageId),
        to: r.tag.id.through(r.imageTagAssignment.tagId),
      }),
    },
  }),
);
