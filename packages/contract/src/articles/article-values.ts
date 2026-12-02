import { z } from "zod";

import { imageId } from "../images/image-values";
import { dateValue } from "../kinds/content-values";
import { tagId, tagSummary } from "../tags/tag-values";

const SINGLE_LINE = /^\P{Cc}*$/v;
const MULTI_LINE = /^[\P{Cc}\t\n\r]*$/v;

const isWellFormed = (value: string): boolean => value.isWellFormed();

/** 記事の ID。 */
export const articleId = z.uuid().describe("記事の ID。");

/** 記事の slug。 */
export const articleSlug = z
  .string()
  .max(100)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/v, {
    error: "英小文字・数字・ハイフンで書く",
  })
  .describe("公開サイトが記事を引く名前(kebab-case)。");

/** 記事のタイトル。 */
export const articleTitle = z
  .string()
  .trim()
  .min(1)
  .max(200)
  .regex(SINGLE_LINE, { error: "改行と制御文字は使えない" })
  .refine(isWellFormed, { error: "対になっていないサロゲートは使えない" })
  .describe("記事のタイトル。");

/** 記事の日付(`YYYY-MM-DD`)。 */
export const articleDate = dateValue
  .refine((value) => !value.startsWith("0000-"), {
    error: "0000 年は使えない",
  })
  .describe("記事の日付(YYYY-MM-DD)。");

/** 記事の概要。 */
export const articleSummaryText = z
  .string()
  .trim()
  .min(1)
  .max(2000)
  .regex(MULTI_LINE, { error: "改行とタブを除く制御文字は使えない" })
  .refine(isWellFormed, { error: "対になっていないサロゲートは使えない" })
  .describe("記事の概要。");

/** 記事の本文(Markdown)。 */
export const articleBody = z
  .string()
  .max(300_000)
  .regex(MULTI_LINE, { error: "改行とタブを除く制御文字は使えない" })
  .refine(isWellFormed, { error: "対になっていないサロゲートは使えない" })
  .describe("記事の本文(Markdown)。");

/** 管理画面に返す、記事の一覧の1件。 */
export const articleSummary = z.object({
  id: articleId,
  slug: articleSlug,
  title: articleTitle,
  date: articleDate,
  coverImageId: imageId
    .nullable()
    .describe("カバーの画像の ID。無ければ null。"),
  summary: articleSummaryText
    .nullable()
    .describe("記事の概要。無ければ null。"),
  tags: z
    .array(tagSummary)
    .describe(
      "記事に付けたタグ。固定タグを先に、普通のタグは記事での件数の多い順。",
    ),
  published: z.boolean().describe("公開しているか。"),
  publishedAt: z.iso
    .datetime({ offset: true })
    .nullable()
    .describe("公開した日時。公開していなければ null。"),
  createdAt: z.iso.datetime({ offset: true }).describe("作った日時。"),
  updatedAt: z.iso
    .datetime({ offset: true })
    .describe("記事の内容を最後に変えた日時。"),
});

/** 管理画面に返す、本文を含む記事。 */
export const articleDetail = articleSummary.extend({
  body: articleBody,
});

/** 記事一覧の絞り込み条件。 */
export const articleListFilter = z.object({
  published: z
    .boolean()
    .optional()
    .describe(
      "公開している記事(true)か非公開の記事(false)に絞る。省くと全件。",
    ),
  tags: z
    .union([
      z.literal("untagged"),
      z.array(tagId.toLowerCase()).transform((ids) => [...new Set(ids)]),
    ])
    .optional()
    .describe("タグ無しは untagged。タグの ID を省くか空にすると全件。"),
  match: z
    .enum(["any", "all"])
    .optional()
    .describe("選んだタグのいずれかを含む(any、既定)か、すべて含む(all)か。"),
});
