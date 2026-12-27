import { z } from "zod";

import { adminAccess } from "../access-errors";
import { tagId, tagSummary } from "./tag-values";

const existing = adminAccess.errors({ NOT_FOUND: { status: 404 } });
const nameTaken = { NAME_TAKEN: { status: 409 } };
const inUse = { TAG_IN_USE: { status: 409 } };
const selected = tagSummary.pick({ id: true });

/** 管理画面でタグを扱う procedure の contract(一覧は images の `tagList`)。 */
export const tags = {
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
    .errors(inUse)
    .route({
      method: "POST",
      path: "/admin/tags/unpin",
      summary:
        "記事コレクションの条件に使っていない固定タグを、普通のタグに戻す",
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
    .errors(inUse)
    .route({
      method: "POST",
      path: "/admin/tags/delete",
      summary:
        "画像や記事に付いていず、記事コレクションの条件にも使っていないタグを消す",
    })
    .input(selected)
    .output(z.void()),
};
