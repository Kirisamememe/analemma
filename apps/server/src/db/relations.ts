import { defineRelations } from "drizzle-orm";

import { article, articleTagAssignment } from "@/db/schema/article";
import { deliveryImage } from "@/db/schema/delivery-image";
import { image } from "@/db/schema/image";
import { imageTagAssignment } from "@/db/schema/image-tags";
import { tag } from "@/db/schema/tag";

/** 画像・記事と、その配信用の画像・タグの関係。 */
export const databaseRelations = defineRelations(
  {
    article,
    articleTagAssignment,
    deliveryImage,
    image,
    imageTagAssignment,
    tag,
  },
  (r) => ({
    article: {
      tags: r.many.tag({
        from: r.article.id.through(r.articleTagAssignment.articleId),
        to: r.tag.id.through(r.articleTagAssignment.tagId),
      }),
    },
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
