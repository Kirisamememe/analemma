import { z } from "zod";

import { adminAccess } from "../access-errors";
import { publishedArticleSummary } from "../articles/public-articles";
import { imageId, publishedImageValue } from "../images/image-values";
import { tagId } from "../tags/tag-values";

/** 1回に受け取る ID の最大の数(画像とタグのそれぞれ)。 */
const REFERENCES_MAX = 1000;

/** 中身が指す ID を、公開サイトが受け取る値で返す procedure の contract。 */
export const publishedValues = adminAccess
  .route({
    method: "POST",
    path: "/admin/page-modules/published-values",
    summary: "中身が指す画像とタグの、公開サイトが受け取る値",
  })
  .input(
    z.object({
      imageIds: z
        .array(imageId.toLowerCase())
        .max(REFERENCES_MAX)
        .describe("画像の項目が指す画像の ID。"),
      tagIds: z
        .array(tagId.toLowerCase())
        .max(REFERENCES_MAX)
        .describe("記事コレクションの条件のタグの ID。"),
    }),
  )
  .output(
    z.object({
      images: z
        .record(imageId, publishedImageValue)
        .describe("画像の ID ごとの、画像の項目の値。"),
      collections: z
        .record(
          tagId,
          z.object({
            articles: z
              .array(publishedArticleSummary)
              .describe("新しい順の、初めの数件の記事。"),
            total: z.int().min(0).describe("公開サイトに渡す記事の件数。"),
          }),
        )
        .describe("タグの ID ごとの、記事コレクションの項目の値。"),
    }),
  );
