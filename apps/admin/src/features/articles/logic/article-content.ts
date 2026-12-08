import type { ApiInputs } from "@/api/api-types";

/** 作成と保存で送る、記事の内容。 */
export type ArticleContent = ApiInputs["admin"]["articles"]["create"];

/** 記事情報の欄に入れた値。 */
export type ArticleFields = Pick<
  ArticleContent,
  "datetime" | "coverImageId"
> & {
  /** slug の欄の文字。 */
  readonly slug: string;
  /** タイトルの欄の文字。 */
  readonly title: string;
  /** 概要の欄の文字。 */
  readonly summary: string;
};

const blankToNull = (value: string): string | null =>
  value.trim() === "" ? null : value;

/** 記事情報の欄と本文から、送る内容を作る。 */
export const toArticleContent = (
  fields: ArticleFields,
  body: string,
): ArticleContent => ({
  slug: blankToNull(fields.slug),
  title: blankToNull(fields.title),
  datetime: fields.datetime,
  coverImageId: fields.coverImageId,
  summary: blankToNull(fields.summary),
  body,
});

/** 送る内容を、記事情報の欄の値に戻す。 */
export const toArticleFields = ({
  slug,
  title,
  datetime,
  coverImageId,
  summary,
}: ArticleContent): ArticleFields => ({
  slug: slug ?? "",
  title: title ?? "",
  datetime,
  coverImageId,
  summary: summary ?? "",
});
