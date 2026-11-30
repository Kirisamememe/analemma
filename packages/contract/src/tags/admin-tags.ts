import { z } from "zod";

import { adminAccess } from "../access-errors";
import { deliveryImage } from "../images/image-values";
import { tagId, tagSummary } from "./tag-values";

const existing = adminAccess.errors({ NOT_FOUND: { status: 404 } });
const nameTaken = { NAME_TAKEN: { status: 409 } };

/** 管理画面でタグを扱う procedure の contract。 */
export const tags = {
  list: adminAccess
    .route({
      method: "GET",
      path: "/admin/tags",
      summary: "管理画面の並び順でタグを返す",
    })
    .output(
      z.object({
        tags: z.array(
          tagSummary.extend({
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
    ),
  create: adminAccess
    .errors(nameTaken)
    .route({
      method: "POST",
      path: "/admin/tags",
      summary: "タグを作る",
    })
    .input(tagSummary.pick({ name: true }))
    .output(tagSummary),
  rename: existing
    .errors(nameTaken)
    .route({
      method: "POST",
      path: "/admin/tags/rename",
      summary: "タグの名前を変える",
    })
    .input(tagSummary)
    .output(tagSummary),
  reorder: adminAccess
    .errors({ ORDER_MISMATCH: { status: 409 } })
    .route({
      method: "POST",
      path: "/admin/tags/reorder",
      summary: "すべてのタグを指定した順に並べ直す",
    })
    .input(z.object({ tagIds: z.array(tagId) }))
    .output(z.void()),
  delete: existing
    .errors({ TAG_IN_USE: { status: 409 } })
    .route({
      method: "POST",
      path: "/admin/tags/delete",
      summary: "画像に付いていないタグを消す",
    })
    .input(tagSummary.pick({ id: true }))
    .output(z.void()),
};
