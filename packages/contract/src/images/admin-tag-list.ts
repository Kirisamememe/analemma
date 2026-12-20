import { z } from "zod";

import { adminAccess } from "../access-errors";
import { adminTag } from "../tags/tag-values";
import { imageScope } from "./image-list";
import { deliveryImage } from "./image-values";

/** 画像の使用枚数とサムネイルを付けた、タグの一覧の contract。 */
export const tagList = adminAccess
  .route({
    method: "GET",
    path: "/admin/tags",
    summary: "固定タグを先に、普通のタグを付けた画像の多い順に並べてタグを返す",
  })
  .input(imageScope.default({}))
  .output(
    z.object({
      tags: z.array(
        adminTag.extend({
          imageCount: z
            .int()
            .nonnegative()
            .describe("このタグを付けた画像の総数。"),
          thumbnailUrls: z
            .array(deliveryImage.shape.url)
            .max(2)
            .describe("このタグを付けた画像のサムネイル。新しく追加した順。"),
        }),
      ),
    }),
  );
