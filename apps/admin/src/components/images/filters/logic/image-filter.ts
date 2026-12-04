import {
  normalizeStatuses,
  sameNormalizedStatuses,
} from "@/components/list-filters/logic/statuses";
import {
  normalizeTagFilter,
  sameNormalizedTagFilter,
} from "@/components/list-filters/logic/tag-filter";
import type { ImageListOptions } from "@/queries/images-query";

/** 絞り込みと並び順を正規化する。 */
export const normalizeImageFilter = (
  next: ImageListOptions,
): ImageListOptions => {
  const statuses = normalizeStatuses(next.statuses);
  return {
    ...normalizeTagFilter(next),
    ...(statuses !== undefined && { statuses }),
    ...(next.order === "taken" && { order: "taken" }),
  };
};

/** タグか状態で画像を絞り込んでいるか。 */
export const isImageFiltered = ({
  tags,
  statuses,
}: ImageListOptions): boolean => tags !== undefined || statuses !== undefined;

/** 現在の絞り込みと並び順を更新する。 */
export const updateImageFilter = (
  current: ImageListOptions,
  update: (current: ImageListOptions) => ImageListOptions,
): ImageListOptions => {
  const next = normalizeImageFilter(update(current));

  if (!sameNormalizedStatuses(current.statuses, next.statuses)) return next;

  if (current.order === next.order && sameNormalizedTagFilter(current, next)) {
    return current;
  }

  return current.statuses === undefined
    ? next
    : { ...next, statuses: current.statuses };
};

/** 並び順を保ったままタグ・一致条件・状態を解除する。 */
export const clearImageFilter = (current: ImageListOptions): ImageListOptions =>
  updateImageFilter(current, ({ order }) => ({ order }));
