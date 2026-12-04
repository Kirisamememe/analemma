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

/** 集計を待つ間、ボタンに残す内訳。 */
export type PreviousSummary = {
  /** 直前の状態別の枚数。 */
  byStatus: CountedImages["counts"]["byStatus"];
  /** 直前にボタンに表示した一致条件。 */
  match: CountedImages["filter"]["match"];
};

type CountState = {
  /** 直前に届いた集計。 */
  last: CountedImages | undefined;
  /** 新しい集計を待っているか。 */
  loading: boolean;
};

/** 現在の条件でも使える枚数と、ボタンだけに残す内訳を返す。 */
export const availableImageCounts = (
  { tags, match, statuses }: CountedImages["filter"],
  { last, loading }: CountState,
) => {
  if (!last) return {};

  const { filter: previous, counts } = last;

  const sameTags = sameNormalizedTagFilter({ tags: previous.tags }, { tags });

  const matchCounts =
    sameTags && sameNormalizedStatuses(previous.statuses, statuses)
      ? counts
      : undefined;

  if (sameTags && previous.match === match) {
    return { byStatus: counts.byStatus, matchCounts };
  }

  if (loading) {
    const multiple = Array.isArray(previous.tags) && previous.tags.length > 1;

    const previousSummary: PreviousSummary = {
      byStatus: counts.byStatus,
      match: multiple ? (previous.match ?? "any") : undefined,
    };

    return { previousSummary, matchCounts };
  }

  if (!sameTags) return {};

  return {
    pendingStatuses: counts.byStatus.map(({ status }) => status),
    matchCounts,
  };
};
