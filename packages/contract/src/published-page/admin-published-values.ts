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
        .describe("画像のフィールドが指す画像の ID。"),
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
        .describe("画像の ID ごとの、画像のフィールドの値。"),
      collections: z
        .record(tagId, z.array(publishedArticleSummary))
        .describe(
          "タグの ID ごとの、記事コレクションのフィールドの値(新しい順)。",
        ),
    }),
  );
