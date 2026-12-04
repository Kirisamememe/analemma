import {
  normalizeTagFilter,
  sameNormalizedTagFilter,
} from "@/components/list-filters/logic/tag-filter";
import type { ImageListOptions } from "@/queries/images-query";

/** 絞り込みと並び順を正規化する。 */
export const normalizeImageFilter = (
  next: ImageListOptions,
): ImageListOptions => ({
  ...normalizeTagFilter(next),
  ...(next.order === "taken" && { order: "taken" }),
});

/** 現在の絞り込みと並び順を更新する。 */
export const updateImageFilter = (
  current: ImageListOptions,
  update: (current: ImageListOptions) => ImageListOptions,
): ImageListOptions => {
  const next = normalizeImageFilter(update(current));

  return current.order === next.order && sameNormalizedTagFilter(current, next)
    ? current
    : next;
};

/** 並び順を保ったままタグの絞り込みと一致条件を解除する。 */
export const clearImageFilter = (current: ImageListOptions): ImageListOptions =>
  updateImageFilter(current, ({ order }) => ({ order }));
