import { z } from "zod";

import { adminAccess } from "../access-errors";
import { imageId } from "../images/image-values";
import { tagId } from "../tags/tag-values";
import {
  articleBody,
  articleDatetime,
  articleDetail,
  articleDraft,
  articleId,
  articleListItem,
  articleSlug,
  articleSummary,
  articleSummaryText,
  articleTitle,
} from "./article-values";

const byId = z.object({ id: articleId });
const tagSelection = byId.extend({ tagId });
const existingTag = adminAccess.errors({ NOT_FOUND: { status: 404 } });

const saving = adminAccess.errors({ SLUG_TAKEN: { status: 409 } });

const articleInput = z.object({
  slug: articleSlug,
  title: articleTitle,
  datetime: articleDatetime,
  coverImageId: imageId.nullable(),
  summary: articleSummaryText.nullable(),
  body: articleBody,
});

/** 管理画面で記事を扱う procedure の contract。 */
export const articles = {
  list: adminAccess
    .route({
      method: "GET",
      path: "/admin/articles",
      summary: "公開中・非公開の記事の一覧(日時の新しい順)",
    })
    .output(z.object({ articles: z.array(articleListItem) })),
  drafts: adminAccess
    .route({
      method: "GET",
      path: "/admin/articles/drafts",
      summary: "下書きの記事の一覧(更新日時の新しい順)",
    })
    .output(z.object({ drafts: z.array(articleDraft) })),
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
      summary: "記事を作る(下書き)",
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
    .output(articleSummary),
  unpublish: adminAccess
    .errors({ NOT_FOUND: { status: 404 } })
    .route({
      method: "POST",
      path: "/admin/articles/unpublish",
      summary: "記事を非公開に戻す",
    })
    .input(byId)
    .output(articleSummary),
  addTag: existingTag
    .route({
      method: "POST",
      path: "/admin/articles/add-tag",
      summary: "記事にタグを付ける",
    })
    .input(tagSelection)
    .output(z.void()),
  removeTag: existingTag
    .route({
      method: "POST",
      path: "/admin/articles/remove-tag",
      summary: "記事からタグを外す",
    })
    .input(tagSelection)
    .output(z.void()),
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
