import { oc } from "@orpc/contract";
import { z } from "zod";

import { kindName } from "../kinds/kind-definition";
import {
  pageModuleContent,
  pageModuleSlug,
  pageModuleTitle,
} from "./page-module-values";

const publishedSummary = z.object({
  kind: kindName,
  slug: pageModuleSlug,
  title: pageModuleTitle,
  publishedAt: z.iso.datetime({ offset: true }).describe("公開した日時。"),
  updatedAt: z.iso
    .datetime({ offset: true })
    .describe("タイトル・slug・中身を最後に変えた日時。"),
});

/** 公開サイトが公開しているページモジュールを読む procedure の contract。 */
export const publicPageModules = {
  list: oc
    .route({
      method: "GET",
      path: "/page-modules",
      summary: "公開しているページモジュールの一覧(作った順)",
    })
    .input(z.object({ kind: kindName.optional() }))
    .output(z.object({ pageModules: z.array(publishedSummary) })),
  get: oc
    .errors({ NOT_FOUND: { status: 404 } })
    .route({
      method: "GET",
      path: "/page-modules/{kind}/{slug}",
      summary: "公開しているページモジュール(無ければ NOT_FOUND)",
    })
    .input(z.object({ kind: kindName, slug: pageModuleSlug }))
    .output(
      publishedSummary.extend({
        content: pageModuleContent.describe(
          "画像と記事コレクションのフィールドを公開サイト向けの値にした中身。定義に無いキーも含む。",
        ),
      }),
    ),
};
