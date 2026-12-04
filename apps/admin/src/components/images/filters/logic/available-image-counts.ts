import type { ApiInputs, ApiOutputs } from "@/api/api-types";
import { sameNormalizedStatuses } from "@/components/list-filters/logic/statuses";
import { sameNormalizedTagFilter } from "@/components/list-filters/logic/tag-filter";

/** 直前の集計と、その条件。 */
export type CountedImages = {
  /** 集計に使った条件。 */
  filter: ApiInputs["admin"]["images"]["counts"];
  /** 条件ごとの枚数。 */
  counts: ApiOutputs["admin"]["images"]["counts"];
};

/** 現在の条件でも使える枚数を返す。 */
export const availableImageCounts = (
  { tags, match, statuses }: CountedImages["filter"],
  last: CountedImages | undefined,
) => {
  if (!last) return {};

  const { filter: previous, counts } = last;

  if (!sameNormalizedTagFilter({ tags: previous.tags }, { tags })) {
    return {};
  }

  return {
    byStatus: previous.match === match ? counts.byStatus : undefined,
    pendingStatuses:
      previous.match === match
        ? undefined
        : counts.byStatus.map(({ status }) => status),
    matchCounts: sameNormalizedStatuses(previous.statuses, statuses)
      ? counts
      : undefined,
  };
};
