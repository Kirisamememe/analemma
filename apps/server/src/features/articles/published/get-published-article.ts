import { imageId } from "@analemma/contract";
import { imageIds } from "@analemma/directives";

import { readListedIn } from "@/features/articles/published/queries/listed-in.query";
import { findPublishedArticle } from "@/features/articles/published/queries/published-articles.query";
import { toPublishedArticle } from "@/features/articles/published/to-published-article";
import { readPublishedImages } from "@/features/images/published/queries/published-images.query";
import { publicProcedures } from "@/procedures";

/** 公開している記事を slug で返す procedure。 */
export const getPublishedArticle = publicProcedures.articles.get.handler(
  async ({ context, errors, input }) => {
    const row = await findPublishedArticle(context.db, input.slug);

    if (row === undefined) {
      throw errors.NOT_FOUND();
    }

    const bodyImageIds = imageIds(row.body).filter(
      (id) => imageId.safeParse(id).success,
    );

    const queryIds = [
      ...new Set([
        ...(row.coverImageId === null ? [] : [row.coverImageId.toLowerCase()]),
        ...bodyImageIds.map((id) => id.toLowerCase()),
      ]),
    ];

    const images =
      queryIds.length === 0
        ? []
        : await readPublishedImages(context.db, queryIds);

    return toPublishedArticle(row, {
      bodyImageIds,
      images,
      listedIn: await readListedIn(context.db, [row.id]),
      origin: context.relyingParty.origin,
    });
  },
);
