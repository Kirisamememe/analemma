import { z } from "zod";

import { adminAccess } from "../access-errors";
import { tagId } from "../tags/tag-values";
import {
  articleContent,
  articleDetail,
  articleDraft,
  articleId,
  articleListItem,
  articleListScope,
  draftArticleDetail,
  listedArticleSummary,
} from "./article-values";
import { incompleteArticleField } from "./check-listed-fields";

const byId = z.object({ id: articleId });
const tagSelection = byId.extend({ tagId });
const existingTag = adminAccess.errors({ NOT_FOUND: { status: 404 } });

const baseUpdatedAt = z.iso
  .datetime({ offset: true })
  .describe(
    "保存する内容が元にした、記事の最終更新日時。記事の今の最終更新日時と違えば、保存を断る。",
  );

const listing = adminAccess.errors({
  NOT_FOUND: { status: 404 },
  SLUG_TAKEN: { status: 409 },
  INCOMPLETE_ARTICLE: {
    status: 409,
    data: z.object({ fields: z.array(incompleteArticleField) }),
  },
});

/** 管理画面で記事を扱う procedure の contract。 */
export const articles = {
  list: adminAccess
    .route({
      method: "GET",
      path: "/admin/articles",
      summary: "公開中・非公開の記事と、下書きの一覧",
    })
    .input(articleListScope)
    .output(
      z.object({
        articles: z
          .array(articleListItem)
          .describe("公開中・非公開の記事。日時の新しい順。"),
        drafts: z
          .array(articleDraft)
          .describe("下書き。更新日時の新しい順。除いたときは空。"),
      }),
    ),
  get: adminAccess
    .errors({ NOT_FOUND: { status: 404 } })
    .route({
      method: "GET",
      path: "/admin/articles/{id}",
      summary: "本文を含む記事",
    })
    .input(byId)
    .output(articleDetail),
  create: adminAccess
    .route({
      method: "POST",
      path: "/admin/articles",
      summary: "記事を作る(下書き)",
    })
    .input(articleContent)
    .output(articleDetail),
  update: listing
    .errors({ STALE: { status: 409 } })
    .route({
      method: "POST",
      path: "/admin/articles/update",
      summary:
        "記事の内容を書き換える(元にした後に書き換わった記事は書き換えない)",
    })
    .input(byId.extend({ ...articleContent.shape, baseUpdatedAt }))
    .output(articleDetail),
  saveDraft: adminAccess
    .errors({
      NOT_FOUND: { status: 404 },
      NOT_DRAFT: { status: 409 },
      STALE: { status: 409 },
    })
    .route({
      method: "POST",
      path: "/admin/articles/save-draft",
      summary:
        "下書きの内容を保存する(下書きでなくなった記事と、元にした後に書き換わった記事は書き換えない)",
    })
    .input(byId.extend({ ...articleContent.shape, baseUpdatedAt }))
    .output(draftArticleDetail),
  publish: listing
    .route({
      method: "POST",
      path: "/admin/articles/publish",
      summary: "記事を公開する",
    })
    .input(byId)
    .output(listedArticleSummary),
  unpublish: listing
    .route({
      method: "POST",
      path: "/admin/articles/unpublish",
      summary: "記事を非公開に戻す",
    })
    .input(byId)
    .output(listedArticleSummary),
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
      summary: "記事を削除する",
    })
    .input(byId)
    .output(z.void()),
};
