import type {
  ContractOutputs,
  PublishedArticleSummary,
  PublishedImageValue,
} from "@analemma/contract";

import {
  type ArticleRow,
  type ArticleSummaryRow,
  isPublished,
} from "@/features/articles/queries/articles.query";
import {
  type ImageWithDelivery,
  type PublishedImage,
  toMissingImage,
  toPublishedImageValue,
  toPublishedImagesById,
} from "@/features/images/to-image";

/** 公開サイトに返す、公開している記事。 */
export type PublishedArticle = ContractOutputs["public"]["articles"]["get"];

/** 記事が参照する公開画像の行と配信用の origin。 */
type ArticleImages = {
  /** 本文から取り出した、UUID の形の画像の ID。 */
  readonly bodyImageIds: readonly string[];
  /** 配信用の画像と結合した、公開している画像の行。 */
  readonly images: readonly ImageWithDelivery[];
  /** 配信用の画像の URL に使う origin。 */
  readonly origin: string;
};

const toCover = (
  coverImageId: string | null,
  imageById: ReadonlyMap<string, PublishedImage>,
): PublishedImageValue | null =>
  coverImageId === null
    ? null
    : toPublishedImageValue(imageById.get(coverImageId.toLowerCase()));

/** 記事の行と公開画像を、公開サイトの一覧に出す概要の形にする。 */
export const toPublishedArticleSummary = (
  row: ArticleSummaryRow,
  imageById: ReadonlyMap<string, PublishedImage>,
): PublishedArticleSummary => {
  const { slug, title, datetime } = row;

  if (
    !isPublished(row) ||
    slug === null ||
    title === null ||
    datetime === null
  ) {
    throw new Error("公開していない記事を公開 API で返そうとした");
  }

  return {
    slug,
    title,
    datetime: datetime.toISOString(),
    cover: toCover(row.coverImageId, imageById),
    summary: row.summary,
  };
};

/** 記事の行と画像の行を、公開サイトに返す形にする。 */
export const toPublishedArticle = (
  row: ArticleRow,
  { bodyImageIds, images, origin }: ArticleImages,
): PublishedArticle => {
  const imageById = toPublishedImagesById(images, origin);
  const summary = toPublishedArticleSummary(row, imageById);

  if (row.publishedAt === null) {
    throw new Error("公開していない記事を公開 API で返そうとした");
  }

  const bodyImages: PublishedArticle["images"] = Object.fromEntries(
    bodyImageIds.flatMap((id) => {
      const found = imageById.get(id.toLowerCase());

      return found === undefined ? [] : [[id, found] as const];
    }),
  );

  return {
    ...summary,
    body: row.body,
    images: bodyImages,
    missingImage: toMissingImage(origin),
    publishedAt: row.publishedAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
};
