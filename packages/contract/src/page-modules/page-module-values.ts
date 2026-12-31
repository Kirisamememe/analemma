import { z } from "zod";

import { kindName } from "../kinds/kind-definition";
import { checkText, KEBAB_CASE, matchRule, SINGLE_LINE } from "../text-rules";

/** ページモジュールの ID。 */
export const pageModuleId = z.uuid().describe("ページモジュールの ID。");

/** ページモジュールの slug。 */
export const pageModuleSlug = matchRule(
  z.string().max(100),
  KEBAB_CASE,
).describe("公開サイトがページモジュールを引く名前(kebab-case)。");

/** ページモジュールのタイトル。 */
export const pageModuleTitle = checkText(
  z.string().trim().min(1).max(200),
  SINGLE_LINE,
).describe("ページモジュールのタイトル。");

/** ページモジュールの中身で、フィールドのキーと値の組。 */
export const pageModuleContent = z
  .record(z.string(), z.json())
  .describe("種類の定義に合う、フィールドのキーと値の組。");

/** ページモジュールの中身の型。 */
export type PageModuleContent = z.output<typeof pageModuleContent>;

/** 管理画面に返す、ページモジュールの一覧の1件。 */
export const pageModuleSummary = z.object({
  id: pageModuleId,
  kind: kindName,
  slug: pageModuleSlug,
  title: pageModuleTitle,
  published: z.boolean().describe("公開しているか。"),
  publishedAt: z.iso
    .datetime({ offset: true })
    .nullable()
    .describe("公開した日時。公開していなければ null。"),
  createdAt: z.iso.datetime({ offset: true }).describe("作った日時。"),
  updatedAt: z.iso
    .datetime({ offset: true })
    .describe("タイトル・slug・中身を最後に変えた日時。"),
});

/** 管理画面に返す、中身を含むページモジュール。 */
export const pageModuleDetail = pageModuleSummary.extend({
  content: pageModuleContent,
});
