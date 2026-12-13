import { z } from "zod";

import { deliveryImage, imageId } from "../images/image-values";
import { tagSummary } from "../tags/tag-values";

const SINGLE_LINE = /^\P{Cc}*$/v;
const MULTI_LINE = /^[\P{Cc}\t\n\r]*$/v;
const MIN_ARTICLE_DATETIME_MS = Date.parse("0001-01-01T00:00:00.000Z");

const isWellFormed = (value: string): boolean => value.isWellFormed();

/** 記事の ID。 */
export const articleId = z.uuid().describe("記事の ID。");

/** 下書きの記事の slug(書式と重なりは、公開中・非公開にするときに確かめる)。 */
export const articleDraftSlug = z
  .string()
  .min(1)
  .max(100)
  .regex(SINGLE_LINE, { error: "改行と制御文字は使えない" })
  .refine(isWellFormed, { error: "対になっていないサロゲートは使えない" })
  .describe(
    "下書きの記事の slug。書式と重なりは、公開中・非公開にするときに確かめる。",
  );

/** 記事の slug。 */
export const articleSlug = articleDraftSlug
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

/** 記事の、公開状態にかかわらず同じ形の項目。 */
const articleCommon = z.object({
  id: articleId,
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
  publishedAt: z.iso
    .datetime({ offset: true })
    .nullable()
    .describe("最後に公開した日時。まだ公開したことがなければ null。"),
  createdAt: z.iso.datetime({ offset: true }).describe("作った日時。"),
  updatedAt: z.iso
    .datetime({ offset: true })
    .describe("記事の内容を最後に変えた日時。"),
});

/** 管理画面に返す、下書きの記事の要約。 */
export const draftArticleSummary = articleCommon.extend({
  status: z.literal("draft"),
  slug: articleDraftSlug.nullable().describe("slug。無ければ null。"),
  title: articleTitle.nullable().describe("タイトル。無ければ null。"),
  datetime: articleDatetime.nullable().describe("記事の日時。無ければ null。"),
});

/** 記事の一覧に返す記事の公開状態。 */
export const articleListStatus = z
  .enum(["published", "unpublished"])
  .describe("記事の一覧に返す記事の公開状態。下書きは含めない。");

/** 記事の一覧に返す記事の公開状態の型。 */
export type ArticleListStatus = z.output<typeof articleListStatus>;

/** 公開中か非公開の記事に欠かせない項目(下書きでは null にできる)。 */
export const listedArticleFields = z.object({
  slug: articleSlug,
  title: articleTitle,
  datetime: articleDatetime,
});

/** 管理画面に返す、公開中か非公開の記事の要約。 */
export const listedArticleSummary = articleCommon.extend({
  status: articleListStatus,
  ...listedArticleFields.shape,
});

/** 管理画面に返す、記事の要約(下書きでは、slug・タイトル・日時が無いことがある)。 */
export const articleSummary = z.discriminatedUnion("status", [
  draftArticleSummary,
  listedArticleSummary,
]);

/** 本文の書き出しの最大の文字数。 */
export const ARTICLE_OPENING_MAX_LENGTH = 160;

/** 管理画面の記事一覧・下書き一覧に返すカバーの画像。 */
export const articleCover = z.object({
  id: imageId,
  deliveryImages: z
    .array(deliveryImage)
    .describe("配信用の画像。幅の昇順。まだ作っていなければ空。"),
});

const nullableCover = articleCover
  .nullable()
  .describe("カバーの画像。未設定か画像が無いときは null。");

/** 管理画面に返す、記事の一覧の1件。 */
export const articleListItem = listedArticleSummary.extend({
  cover: nullableCover,
});

/** 管理画面に返す、下書きの一覧の1件。 */
export const articleDraft = draftArticleSummary
  .pick({ id: true, title: true, updatedAt: true, tags: true })
  .extend({
    cover: nullableCover,
    opening: z
      .string()
      .max(ARTICLE_OPENING_MAX_LENGTH)
      .describe("本文の書き出し(Markdown の記法を除いた先頭160文字)。"),
  });

/** 管理画面に返す、本文を含む下書きの記事。 */
export const draftArticleDetail = draftArticleSummary.extend({
  body: articleBody,
});

/** 記事の内容(作成と書き換えで送る項目)。 */
export const articleContent = draftArticleDetail.pick({
  slug: true,
  title: true,
  datetime: true,
  coverImageId: true,
  summary: true,
  body: true,
});

/** 管理画面に返す、本文を含む記事。 */
export const articleDetail = z.discriminatedUnion("status", [
  draftArticleDetail,
  listedArticleSummary.extend({ body: articleBody }),
]);
