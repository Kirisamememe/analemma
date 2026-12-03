import { z } from "zod";

import { deliveryImage, imageId } from "../images/image-values";
import { tagFilter, tagSummary } from "../tags/tag-values";

const SINGLE_LINE = /^\P{Cc}*$/v;
const MULTI_LINE = /^[\P{Cc}\t\n\r]*$/v;
const MIN_ARTICLE_DATETIME_MS = Date.parse("0001-01-01T00:00:00.000Z");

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

/** 記事の日時(ISO 8601、時差付き)。 */
export const articleDatetime = z.iso
  .datetime({ offset: true })
  .refine(
    (value) =>
      !value.startsWith("0000-") &&
      Date.parse(value) >= MIN_ARTICLE_DATETIME_MS,
    {
      error: "0001 年より前は使えない",
    },
  )
  .describe("記事の日時(ISO 8601、時差付き)。");

/** 記事の公開状態。 */
export const articleStatus = z
  .enum(["draft", "published", "unpublished"])
  .describe(
    "記事の公開状態。draft は下書き、published は公開中、unpublished は非公開。",
  );

/** 記事の公開状態の型。 */
export type ArticleStatus = z.output<typeof articleStatus>;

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
  datetime: articleDatetime,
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
  status: articleStatus,
  publishedAt: z.iso
    .datetime({ offset: true })
    .nullable()
    .describe("最後に公開した日時。まだ公開したことがなければ null。"),
  createdAt: z.iso.datetime({ offset: true }).describe("作った日時。"),
  updatedAt: z.iso
    .datetime({ offset: true })
    .describe("記事の内容を最後に変えた日時。"),
});

/** 本文の書き出しの最大の文字数。 */
export const ARTICLE_OPENING_MAX_LENGTH = 160;

/** 一覧で絞れる記事の公開状態。 */
export const articleListStatus = z
  .enum(["published", "unpublished"])
  .describe("一覧で絞れる記事の公開状態。下書きは含めない。");

/** 一覧で絞れる記事の公開状態の型。 */
export type ArticleListStatus = z.output<typeof articleListStatus>;

/** 記事一覧の並び順。 */
export const articleListOrder = z
  .enum(["written", "published"])
  .describe(
    "記事一覧の並び順。written は日時の新しい順、published は公開日時の新しい順。",
  );

/** 記事一覧の並び順の型。 */
export type ArticleListOrder = z.output<typeof articleListOrder>;

/** 管理画面の記事一覧・下書き一覧に返すカバーの画像。 */
export const articleCover = z.object({
  id: imageId,
  deliveryImages: z
    .array(deliveryImage)
    .describe("配信用の画像。幅の昇順。まだ作っていなければ空。"),
});

/** 管理画面に返す、記事の一覧の1件。 */
export const articleListItem = articleSummary.extend({
  status: articleListStatus,
  cover: articleCover
    .nullable()
    .describe("カバーの画像。未設定か画像が無いときは null。"),
});

/** 管理画面に返す、下書きの一覧の1件。 */
export const articleDraft = z.object({
  id: articleId,
  title: articleTitle,
  updatedAt: z.iso
    .datetime({ offset: true })
    .describe("記事の内容を最後に変えた日時。"),
  tags: z
    .array(tagSummary)
    .describe(
      "記事に付けたタグ。固定タグを先に、普通のタグは記事での件数の多い順。",
    ),
  cover: articleCover
    .nullable()
    .describe("カバーの画像。未設定か画像が無いときは null。"),
  opening: z
    .string()
    .max(ARTICLE_OPENING_MAX_LENGTH)
    .describe("本文の書き出し(Markdown の記法を除いた先頭160文字)。"),
});

/** 管理画面に返す、本文を含む記事。 */
export const articleDetail = articleSummary.extend({
  body: articleBody,
});

/** 記事一覧の絞り込みと並び順。 */
export const articleListFilter = tagFilter.extend({
  statuses: z
    .array(articleListStatus)
    .transform((statuses) => [...new Set(statuses)])
    .optional()
    .describe(
      "指定した公開状態の記事に絞る(published・unpublished)。省くか空なら両方。",
    ),
  order: articleListOrder
    .optional()
    .describe(
      "記事一覧の並び順。written(既定)は日時の新しい順、published は公開日時の新しい順。",
    ),
});
