import type { ApiOutputs } from "@/api/api-types";
import {
  IMAGE_PAGE_SIZE,
  type ImageListOptions,
  type ImageScope,
  type ImageSummary,
} from "@/queries/images-query";

type ImagePage = Record<"images", readonly Record<"id", string>[]>;

/** 続きを読み終えた一覧の、最後のページの番号を返す。 */
export const lastPageIndex = (
  pages: readonly ImagePage[],
  hasNext: boolean,
): number | undefined =>
  pages.length > 0 && (!hasNext || pages.at(-1)?.images.length === 0)
    ? pages.length - 1
    : undefined;

/** 画像が一覧のタグの条件に合うかを返す。 */
export const matchesImageTags = (
  image: Pick<ImageSummary, "tags">,
  { tags, match }: ImageListOptions,
): boolean => {
  if (tags === undefined || tags.length === 0) return true;

  if (tags === "untagged") return image.tags.length === 0;

  const has = (id: string) => image.tags.some((tag) => tag.id === id);

  return match === "all"
    ? tags.every((id) => has(id))
    : tags.some((id) => has(id));
};

/** 画像の状態を一覧の絞り込みに使う値にまとめる。 */
export const filterStatus = (status: ImageSummary["status"]) =>
  status === "unreadable" || status === "interrupted" ? "failed" : status;

/** 画像が選択中の状態に当てはまるか。 */
export const matchesStatus = (
  image: Pick<ImageSummary, "status">,
  statuses: ImageListOptions["statuses"],
): boolean =>
  statuses === undefined ||
  statuses.length === 0 ||
  statuses.includes(filterStatus(image.status));

/** 画像が、画面の決めた範囲に入るか。 */
export const isInScope = (
  image: Pick<ImageSummary, "status">,
  { excludesUnpublished = false }: ImageScope,
): boolean => !(excludesUnpublished && image.status === "unpublished");

/** 画像がタグと状態の両方の条件に合うか。 */
export const matchesImageFilter = (
  image: ImageSummary,
  options: ImageListOptions,
): boolean =>
  matchesStatus(image, options.statuses) && matchesImageTags(image, options);

type ImagesPage = ApiOutputs["admin"]["images"]["list"];

/** ページをまたいで重複した画像を、後のページの位置と内容で返す。 */
export const uniqueImagePages = (
  pages: readonly ImagesPage[],
): readonly ImagesPage[] => {
  if (pages.length < 2) return pages;

  const lastPage = new Map<string, number>();
  let count = 0;

  for (const [index, { images }] of pages.entries()) {
    count += images.length;

    for (const { id } of images) lastPage.set(id, index);
  }

  if (lastPage.size === count) return pages;

  return pages.map((page, index) => {
    const images = page.images.filter(({ id }) => lastPage.get(id) === index);
    return images.length === page.images.length ? page : { ...page, images };
  });
};

/** 読んだページから、範囲に入らない画像を除く。 */
export const pagesInScope = (
  pages: readonly ImagesPage[],
  scope: ImageScope,
): readonly ImagesPage[] =>
  pages.map((page) => ({
    ...page,
    images: page.images.filter((image) => isInScope(image, scope)),
  }));

/** 読んだ画像のうち新しい条件に合うものを、先頭の1ページ分まで返す。 */
export const previewImagesPage = (
  pages: readonly ImagesPage[],
  options: ImageListOptions,
): ImagesPage | undefined => {
  const images = uniqueImagePages(pages)
    .flatMap((page) =>
      page.images.filter((image) => matchesImageFilter(image, options)),
    )
    .slice(0, IMAGE_PAGE_SIZE);

  return images.length > 0 ? { images, nextCursor: null } : undefined;
};
