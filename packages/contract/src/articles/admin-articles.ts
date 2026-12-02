import { z } from "zod";

import { adminAccess } from "../access-errors";
import { imageId } from "../images/image-values";
import {
  articleBody,
  articleDate,
  articleDetail,
  articleId,
  articleSlug,
  articleSummary,
  articleSummaryItem,
  articleTitle,
} from "./article-values";

const byId = z.object({ id: articleId });

const saving = adminAccess.errors({ SLUG_TAKEN: { status: 409 } });

const articleInput = z.object({
  slug: articleSlug,
  title: articleTitle,
  date: articleDate,
  coverImageId: imageId.nullable(),
  summary: articleSummary.nullable(),
  body: articleBody,
});

/** 管理画面で記事を扱う procedure の contract。 */
export const articles = {
  list: adminAccess
    .route({
      method: "GET",
      path: "/admin/articles",
      summary: "記事の一覧(日付の新しい順)",
    })
    .input(
      z.object({
        published: z
          .boolean()
          .optional()
          .describe(
            "公開している記事(true)か非公開の記事(false)に絞る。省くと全件。",
          ),
      }),
    )
    .output(z.object({ articles: z.array(articleSummaryItem) })),
  get: adminAccess
    .errors({ NOT_FOUND: { status: 404 } })
    .route({
      method: "GET",
      path: "/admin/articles/{id}",
      summary: "本文を含む記事",
    })
    .input(byId)
    .output(articleDetail),
  create: saving
    .route({
      method: "POST",
      path: "/admin/articles",
      summary: "記事を作る(公開はしない)",
    })
    .input(articleInput)
    .output(articleDetail),
  update: saving
    .errors({ NOT_FOUND: { status: 404 } })
    .route({
      method: "POST",
      path: "/admin/articles/update",
      summary: "記事の内容を書き換える",
    })
    .input(byId.extend(articleInput.shape))
    .output(articleDetail),
  publish: adminAccess
    .errors({ NOT_FOUND: { status: 404 } })
    .route({
      method: "POST",
      path: "/admin/articles/publish",
      summary: "記事を公開する",
    })
    .input(byId)
    .output(articleSummaryItem),
  unpublish: adminAccess
    .errors({ NOT_FOUND: { status: 404 } })
    .route({
      method: "POST",
      path: "/admin/articles/unpublish",
      summary: "記事を非公開に戻す",
    })
    .input(byId)
    .output(articleSummaryItem),
  delete: adminAccess
    .errors({ NOT_FOUND: { status: 404 } })
    .route({
      method: "POST",
      path: "/admin/articles/delete",
      summary: "記事を消す",
    })
    .input(byId)
    .output(z.void()),
};
