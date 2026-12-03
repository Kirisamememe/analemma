import {
  ARTICLE_OPENING_MAX_LENGTH,
  type ContractOutputs,
} from "@analemma/contract";

import type {
  ArticleRow,
  ArticleSummaryRow,
} from "@/features/articles/queries/articles.query";
import type { DeliveryImageRow } from "@/features/images/queries/delivery-images.query";
import { toAdminDeliveryImages } from "@/features/images/to-image";
import { extractPlainText } from "@/platform/markdown/extract-plain-text";

type ArticleOutputs = ContractOutputs["admin"]["articles"];

/** 管理画面に返す、記事の要約。 */
export type ArticleSummary = ArticleOutputs["publish"];

/** 管理画面に返す、記事の一覧の1件。 */
export type ArticleListItem = ArticleOutputs["list"]["articles"][number];

/** 管理画面に返す、下書きの一覧の1件。 */
export type ArticleDraft = ArticleOutputs["drafts"]["drafts"][number];

/** 管理画面に返す、本文を含む記事。 */
export type ArticleDetail = ArticleOutputs["get"];

/** 下書きの一覧に並べる記事の行。 */
export type ArticleDraftRow = Pick<
  ArticleRow,
  "id" | "title" | "coverImageId" | "body" | "updatedAt"
>;

/** カバー画像の ID から配信用の画像を引く対応表。 */
export type ArticleCoverMap = ReadonlyMap<string, readonly DeliveryImageRow[]>;

/** 記事の一覧・下書き一覧に添える関連。 */
export type ArticleListRelations = {
  /** 記事に付けたタグ。 */
  readonly tags: ArticleSummary["tags"];
  /** カバー画像の ID から配信用の画像を引く対応表。 */
  readonly covers: ArticleCoverMap;
};

const toArticleCover = (
  coverImageId: string | null,
  covers: ArticleCoverMap,
): ArticleListItem["cover"] => {
  if (coverImageId === null) return null;

  const delivery = covers.get(coverImageId);

  return delivery === undefined
    ? null
    : { id: coverImageId, deliveryImages: toAdminDeliveryImages(delivery) };
};

/** 記事の行を、本文を除いた要約の形にする。 */
export const toArticleSummary = (
  row: ArticleSummaryRow,
  tags: ArticleSummary["tags"],
): ArticleSummary => ({
  id: row.id,
  slug: row.slug,
  title: row.title,
  datetime: row.datetime.toISOString(),
  coverImageId: row.coverImageId,
  summary: row.summary,
  tags,
  status: row.status,
  publishedAt: row.publishedAt?.toISOString() ?? null,
  createdAt: row.createdAt.toISOString(),
  updatedAt: row.updatedAt.toISOString(),
});

/** 記事の行を、カバー付きの管理画面一覧の1件の形にする。 */
export const toArticleListItem = (
  row: ArticleSummaryRow,
  { tags, covers }: ArticleListRelations,
): ArticleListItem => {
  if (row.status === "draft") {
    throw new Error("下書きの記事は一覧に返せない");
  }

  return {
    ...toArticleSummary(row, tags),
    status: row.status,
    cover: toArticleCover(row.coverImageId, covers),
  };
};

const truncateOpening = (text: string): string => {
  if (text.length <= ARTICLE_OPENING_MAX_LENGTH) return text;

  let result = "";

  for (const char of text) {
    if (result.length + char.length > ARTICLE_OPENING_MAX_LENGTH) break;

    result += char;
  }

  return result.trimEnd();
};

/** 下書きの行を、書き出しとカバー付きの一覧の1件の形にする。 */
export const toArticleDraft = (
  row: ArticleDraftRow,
  { tags, covers }: ArticleListRelations,
): ArticleDraft => ({
  id: row.id,
  title: row.title,
  updatedAt: row.updatedAt.toISOString(),
  tags,
  cover: toArticleCover(row.coverImageId, covers),
  opening: truncateOpening(extractPlainText(row.body)),
});

/** 記事の行を、本文を含む形にする。 */
export const toArticleDetail = (
  row: ArticleRow,
  tags: ArticleDetail["tags"],
): ArticleDetail => ({
  ...toArticleSummary(row, tags),
  body: row.body,
});
