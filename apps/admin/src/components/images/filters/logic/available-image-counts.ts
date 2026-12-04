import { sameNormalizedStatuses } from "@/components/list-filters/logic/statuses";
import { sameNormalizedTagFilter } from "@/components/list-filters/logic/tag-filter";
import type { CountedImages, ImageListOptions } from "@/queries/images-query";

/** 現在の条件でも使える枚数を返す。 */
export const availableImageCounts = (
  { tags, match, statuses }: ImageListOptions,
  last: CountedImages | undefined,
) => {
  if (!last) return {};

  const { filter: previous, counts } = last;

  if (!sameNormalizedTagFilter({ tags: previous.tags }, { tags })) {
    return {};
  }

  return {
    byStatus: previous.match === match ? counts.byStatus : undefined,
    matchCounts: sameNormalizedStatuses(previous.statuses, statuses)
      ? counts
      : undefined,
  };
};

/** 条件に合う変換中の画像の枚数。 */
export const processingCount = (counts: CountedImages["counts"] | undefined) =>
  counts?.byStatus.find(({ status }) => status === "processing")?.count ?? 0;
