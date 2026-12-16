import { z } from "zod";

import { adminAccess } from "../access-errors";
import { imageScope } from "../images/image-list";
import { deliveryImage } from "../images/image-values";
import { tagId, tagSummary } from "./tag-values";

const existing = adminAccess.errors({ NOT_FOUND: { status: 404 } });
const nameTaken = { NAME_TAKEN: { status: 409 } };
const selected = tagSummary.pick({ id: true });

/** 管理画面でタグを扱う procedure の contract。 */
export const tags = {
  list: adminAccess
    .route({
      method: "GET",
      path: "/admin/tags",
      summary:
        "固定タグを先に、普通のタグを付けた画像の多い順に並べてタグを返す",
    })
    .input(imageScope.default({}))
    .output(
      z.object({
        tags: z.array(
          tagSummary.extend({
            pinned: z.boolean().describe("固定タグか。"),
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
      summary: "普通のタグを作る",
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
  pin: existing
    .route({
      method: "POST",
      path: "/admin/tags/pin",
      summary: "タグを固定タグにして、固定タグの末尾に足す",
    })
    .input(selected)
    .output(z.void()),
  unpin: existing
    .route({
      method: "POST",
      path: "/admin/tags/unpin",
      summary: "固定タグを普通のタグに戻す",
    })
    .input(selected)
    .output(z.void()),
  reorderPinned: adminAccess
    .errors({ ORDER_MISMATCH: { status: 409 } })
    .route({
      method: "POST",
      path: "/admin/tags/reorder-pinned",
      summary: "すべての固定タグを指定した順に並べ直す",
    })
    .input(z.object({ tagIds: z.array(tagId) }))
    .output(z.void()),
  delete: existing
    .errors({ TAG_IN_USE: { status: 409 } })
    .route({
      method: "POST",
      path: "/admin/tags/delete",
      summary: "画像や記事に付いていないタグを消す",
    })
    .input(selected)
    .output(z.void()),
};
