import { z } from "zod";

import { kindName } from "../kinds/kind-definition";

const isWellFormed = (value: string): boolean => value.isWellFormed();

/** ページモジュールの ID。 */
export const pageModuleId = z.uuid().describe("ページモジュールの ID。");

/** ページモジュールの slug。 */
export const pageModuleSlug = z
  .string()
  .max(100)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/v, {
    error: "英小文字・数字・ハイフンで書く",
  })
  .describe("公開サイトがページモジュールを引く名前(kebab-case)。");

/** ページモジュールのタイトル。 */
export const pageModuleTitle = z
  .string()
  .trim()
  .min(1)
  .max(200)
  .regex(/^\P{Cc}*$/v, { error: "改行と制御文字は使えない" })
  .refine(isWellFormed, { error: "対になっていないサロゲートは使えない" })
  .describe("ページモジュールのタイトル。");

/** ページモジュールの中身で、項目のキーと値の組。 */
export const pageModuleContent = z
  .record(z.string(), z.json())
  .describe("種類の定義に合う、項目のキーと値の組。");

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
