import { z } from "zod";

import { adminAccess } from "../access-errors";
import { contentIssues } from "../kinds/content-issues";
import { kindName } from "../kinds/kind-definition";
import {
  pageModuleContent,
  pageModuleDetail,
  pageModuleId,
  pageModuleSlug,
  pageModuleSummary,
  pageModuleTitle,
} from "./page-module-values";

const byId = z.object({ id: pageModuleId });

const saving = adminAccess.errors({
  SLUG_TAKEN: { status: 409 },
  INVALID_CONTENT: {
    status: 400,
    data: z.object({ issues: contentIssues }),
  },
});

/** 管理画面でページモジュールを扱う procedure の contract。 */
export const pageModules = {
  list: adminAccess
    .route({
      method: "GET",
      path: "/admin/page-modules",
      summary: "ページモジュールの一覧(作った順)",
    })
    .output(z.object({ pageModules: z.array(pageModuleSummary) })),
  get: adminAccess
    .errors({ NOT_FOUND: { status: 404 } })
    .route({
      method: "GET",
      path: "/admin/page-modules/{id}",
      summary: "中身を含むページモジュール",
    })
    .input(byId)
    .output(pageModuleDetail),
  create: saving
    .errors({ UNKNOWN_KIND: { status: 400 } })
    .route({
      method: "POST",
      path: "/admin/page-modules",
      summary: "種類を選んでページモジュールを作る(公開はしない)",
    })
    .input(
      z.object({
        kind: kindName,
        slug: pageModuleSlug,
        title: pageModuleTitle,
        content: pageModuleContent,
      }),
    )
    .output(pageModuleDetail),
  update: saving
    .errors({ NOT_FOUND: { status: 404 } })
    .route({
      method: "POST",
      path: "/admin/page-modules/update",
      summary: "ページモジュールのタイトル・slug・中身を書き換える",
    })
    .input(
      byId.extend({
        slug: pageModuleSlug,
        title: pageModuleTitle,
        content: pageModuleContent,
      }),
    )
    .output(pageModuleDetail),
  publish: adminAccess
    .errors({ NOT_FOUND: { status: 404 } })
    .route({
      method: "POST",
      path: "/admin/page-modules/publish",
      summary: "ページモジュールを公開する",
    })
    .input(byId)
    .output(pageModuleSummary),
  unpublish: adminAccess
    .errors({ NOT_FOUND: { status: 404 } })
    .route({
      method: "POST",
      path: "/admin/page-modules/unpublish",
      summary: "ページモジュールを非公開に戻す",
    })
    .input(byId)
    .output(pageModuleSummary),
  delete: adminAccess
    .errors({ NOT_FOUND: { status: 404 } })
    .route({
      method: "POST",
      path: "/admin/page-modules/delete",
      summary: "ページモジュールを削除する",
    })
    .input(byId)
    .output(z.void()),
};
