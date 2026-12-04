import type { ApiOutputs } from "@/api/api-types";
import { sameNormalizedStatuses } from "@/components/list-filters/logic/statuses";
import { sameNormalizedTagFilter } from "@/components/list-filters/logic/tag-filter";
import type { ImageListOptions } from "@/queries/images-query";

type Counts = ApiOutputs["admin"]["images"]["counts"];

/** 集計した条件とその結果。 */
export type CountedImages = {
  /** 集計した条件。 */
  filter: ImageListOptions;
  /** 条件ごとの枚数。 */
  counts: Counts;
};

/** 現在の条件でも使える枚数を返す。 */
export const availableImageCounts = (
  filter: ImageListOptions,
  last: CountedImages | undefined,
) => {
  const byStatus =
    last && sameNormalizedTagFilter(last.filter, filter)
      ? last.counts.byStatus
      : undefined;

  const matchCounts =
    last &&
    sameNormalizedTagFilter(
      { tags: last.filter.tags },
      { tags: filter.tags },
    ) &&
    sameNormalizedStatuses(last.filter.statuses, filter.statuses)
      ? last.counts
      : undefined;

  return { byStatus, matchCounts };
};

/** 条件に合う変換中の画像の枚数。 */
export const processingCount = (counts: Counts | undefined) =>
  counts?.byStatus.find(({ status }) => status === "processing")?.count ?? 0;
