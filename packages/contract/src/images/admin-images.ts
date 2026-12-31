import { z } from "zod";

import { adminAccess } from "../access-errors";
import { tagId } from "../tags/tag-values";
import {
  imageListCursor,
  imageListFilter,
  imageListOptions,
  imageListPage,
  imageListStatus,
} from "./image-list";
import {
  adminImage,
  IMAGE_BATCH_MAX,
  imageAlt,
  imageDescription,
  imageId,
  imageTitle,
  photoFile,
} from "./image-values";

const byId = z.object({ id: imageId });
const tagSelection = byId.extend({ tagId });
const existingTag = adminAccess.errors({ NOT_FOUND: { status: 404 } });

/** 管理画面で画像を扱う procedure の contract。 */
export const images = {
  list: adminAccess
    .route({
      method: "GET",
      path: "/admin/images",
      summary:
        "タグと状態で絞り込み、アップロード順か撮影日時順で読む画像の一覧",
    })
    .input(imageListPage)
    .output(
      z.object({
        images: z.array(adminImage),
        nextCursor: imageListCursor
          .nullable()
          .describe("次のページを読むときの cursor。次が無ければ null。"),
      }),
    ),
  counts: adminAccess
    .route({
      method: "GET",
      path: "/admin/images/counts",
      summary: "画像の総枚数、タグ無しの枚数、タグの条件と状態ごとの枚数",
    })
    .input(imageListFilter)
    .output(
      z.object({
        total: z.int().nonnegative(),
        untagged: z.int().nonnegative(),
        any: z
          .int()
          .nonnegative()
          .describe(
            "状態の条件を保ち、タグの一致条件を any にしたときの枚数。",
          ),
        all: z
          .int()
          .nonnegative()
          .describe(
            "状態の条件を保ち、タグの一致条件を all にしたときの枚数。",
          ),
        byStatus: z
          .array(
            z.object({
              status: imageListStatus,
              count: z.int().positive(),
            }),
          )
          .describe(
            "タグの条件だけで絞った状態別の枚数。変換失敗はまとめ、0枚の状態は省く。",
          ),
        byTag: z
          .array(z.object({ tagId, count: z.int().positive() }))
          .describe(
            "タグごとの枚数。総枚数と同じ範囲で数え、0枚のタグは省く。タグの ID の順。",
          ),
      }),
    ),
  browseNeighbors: adminAccess
    .errors({ NOT_FOUND: { status: 404 } })
    .route({
      method: "GET",
      path: "/admin/images/{id}/browse-neighbors",
      summary: "一覧の絞り込みと並び順に従って前後の画像の ID を返す",
    })
    .input(imageListOptions.extend({ id: imageId }))
    .output(
      z.object({
        previous: imageId
          .nullable()
          .describe(
            "一覧で一つ手前の画像の ID。アップロード順では一つ新しい画像。",
          ),
        next: imageId
          .nullable()
          .describe(
            "一覧で一つ先の画像の ID。アップロード順では一つ古い画像。",
          ),
      }),
    ),
  get: adminAccess
    .errors({ NOT_FOUND: { status: 404 } })
    .route({
      method: "GET",
      path: "/admin/images/{id}",
      summary: "画像",
    })
    .input(byId)
    .output(adminImage),
  getMany: adminAccess
    .route({
      method: "GET",
      path: "/admin/images/by-ids",
      summary: "ID で指定した画像(公開していない画像も含む)",
    })
    .input(
      z.object({
        ids: z
          .array(imageId.toLowerCase())
          .max(IMAGE_BATCH_MAX)
          .transform((ids) => [...new Set(ids)])
          .describe("引く画像の ID。"),
      }),
    )
    .output(
      z.object({
        images: z
          .array(adminImage)
          .describe("見つかった画像。渡した ID の順。無い画像は入れない。"),
      }),
    ),
  upload: adminAccess
    .errors({ UNSUPPORTED_FORMAT: { status: 415 } })
    .route({
      method: "POST",
      path: "/admin/images/upload",
      summary:
        "写真1枚を受け取り、撮影の情報を持つ、変換を待つ画像を作る(変換を終えると公開になる)",
    })
    .input(
      z.object({
        photo: photoFile,
        title: imageTitle.nullable().optional(),
      }),
    )
    .output(adminImage),
  update: adminAccess
    .errors({ NOT_FOUND: { status: 404 } })
    .route({
      method: "POST",
      path: "/admin/images/update",
      summary: "画像のタイトル・説明・alt を書き換える",
    })
    .input(
      byId.extend({
        title: imageTitle.nullable(),
        description: imageDescription.nullable(),
        alt: imageAlt.nullable(),
      }),
    )
    .output(adminImage),
  publish: adminAccess
    .errors({
      NOT_FOUND: { status: 404 },
      NOT_CONVERTED: { status: 409 },
    })
    .route({
      method: "POST",
      path: "/admin/images/publish",
      summary: "画像を公開する",
    })
    .input(byId)
    .output(adminImage),
  unpublish: adminAccess
    .errors({
      NOT_FOUND: { status: 404 },
      NOT_CONVERTED: { status: 409 },
    })
    .route({
      method: "POST",
      path: "/admin/images/unpublish",
      summary: "画像を非公開にする",
    })
    .input(byId)
    .output(adminImage),
  addTag: existingTag
    .route({
      method: "POST",
      path: "/admin/images/add-tag",
      summary: "画像にタグを付ける",
    })
    .input(tagSelection)
    .output(z.void()),
  removeTag: existingTag
    .route({
      method: "POST",
      path: "/admin/images/remove-tag",
      summary: "画像からタグを外す",
    })
    .input(tagSelection)
    .output(z.void()),
  delete: adminAccess
    .errors({ NOT_FOUND: { status: 404 } })
    .route({
      method: "POST",
      path: "/admin/images/delete",
      summary: "画像を削除する",
    })
    .input(byId)
    .output(z.void()),
};
