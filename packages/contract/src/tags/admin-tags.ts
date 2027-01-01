import { z } from "zod";

import { adminAccess } from "../access-errors";
import {
  adminTag,
  tagId,
  tagMaterial,
  tagScope,
  tagSummary,
  tagUsage,
} from "./tag-values";

const existing = adminAccess.errors({ NOT_FOUND: { status: 404 } });
const nameTaken = { NAME_TAKEN: { status: 409 } };
const inUse = { TAG_IN_USE: { status: 409 } };
const selected = tagSummary.pick({ id: true });

/** 管理画面でタグを扱う procedure の contract。 */
export const tags = {
  list: adminAccess
    .route({
      method: "GET",
      path: "/admin/tags",
      summary: "すべてのタグを、固定タグを先に、普通のタグを件数の多い順に返す",
    })
    .input(
      z.object({
        scope: tagScope.describe(
          "普通のタグを並べる件数を、どこで数えるか。素材ならその素材だけで数え、all ならすべての素材で数えて使用件数も返す。",
        ),
      }),
    )
    .output(
      z.discriminatedUnion("scope", [
        z.object({ scope: tagMaterial, tags: z.array(adminTag) }),
        z.object({
          scope: z.literal("all"),
          tags: z.array(adminTag.extend({ usage: tagUsage })),
        }),
      ]),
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
        "画像にも記事にも付いておらず、記事コレクションの条件にも使っていないタグを削除する",
    })
    .input(selected)
    .output(z.void()),
};
