import {
  type ContractOutputs,
  MISSING_IMAGE,
  type PublishedImageValue,
} from "@analemma/contract";

import {
  type ArticleRow,
  isPublished,
} from "@/features/articles/queries/articles.query";
import type { readPublishedImages } from "@/features/images/published/queries/published-images.query";
import { toPublishedImage } from "@/features/images/to-image";

/** 公開サイトに返す、公開している記事。 */
export type PublishedArticle = ContractOutputs["public"]["articles"]["get"];

type PublishedImage = ContractOutputs["public"]["images"]["get"];

/** 記事が参照する公開画像の行と配信用の origin。 */
type ArticleImages = {
  /** 本文から取り出した、UUID の形の画像の ID。 */
  readonly bodyImageIds: readonly string[];
  /** 配信用の画像と結合した、公開している画像の行。 */
  readonly images: Awaited<ReturnType<typeof readPublishedImages>>;
  /** 配信用の画像の URL に使う origin。 */
  readonly origin: string;
};

const toCover = (
  coverImageId: string | null,
  imageById: ReadonlyMap<string, PublishedImage>,
): PublishedImageValue | null => {
  if (coverImageId === null) return null;

  const image = imageById.get(coverImageId.toLowerCase());

  return image === undefined
    ? { available: false }
    : { available: true, image };
};

const toMissingImage = (origin: string): PublishedArticle["missingImage"] => {
  const { path, width, height } = MISSING_IMAGE;

  return { url: new URL(path, origin).href, width, height };
};

/** 記事の行と画像の行を、公開サイトに返す形にする。 */
export const toPublishedArticle = (
  row: ArticleRow,
  { bodyImageIds, images, origin }: ArticleImages,
): PublishedArticle => {
  const { slug, title, datetime, publishedAt } = row;

  if (
    !isPublished(row) ||
    slug === null ||
    title === null ||
    datetime === null ||
    publishedAt === null
  ) {
    throw new Error("公開していない記事を公開 API で返そうとした");
  }

  const imageById = new Map<string, PublishedImage>();

  for (const [id, rows] of Map.groupBy(images, ({ image }) => image.id)) {
    const published = toPublishedImage(rows, origin);

    if (published !== undefined) {
      imageById.set(id, published);
    }
  }

  const bodyImages: PublishedArticle["images"] = Object.fromEntries(
    bodyImageIds.flatMap((id) => {
      const found = imageById.get(id.toLowerCase());

      return found === undefined ? [] : [[id, found] as const];
    }),
  );

  return {
    slug,
    title,
    datetime: datetime.toISOString(),
    cover: toCover(row.coverImageId, imageById),
    summary: row.summary,
    body: row.body,
    images: bodyImages,
    missingImage: toMissingImage(origin),
    publishedAt: publishedAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
};
