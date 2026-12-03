import { type ReactNode, type RefObject, useState } from "react";

import { FilterConditions, type ChangeImageFilter } from "./filter-conditions";
import { MatchCountsContext } from "./match-counts-context";

import type { ApiOutputs } from "@/api/api-types";
import { useAppContext } from "@/api/app-context";
import { useApiQuery } from "@/api/server-state/server-state";
import {
  type TagCondition,
  toggleTag,
} from "@/components/list-filters/logic/tag-selection";
import { TagFilter } from "@/components/list-filters/tag-filter";
import { FilterBand } from "@/components/list-filters/ui/filter-band";
import { TagRailSlot } from "@/components/list-filters/ui/tag-rail-slot";
import { ErrorState } from "@/components/states/ui/error-state";
import { useTranslate } from "@/i18n/use-translate";
import {
  IMAGE_COUNTS_KEY,
  loadImageCounts,
} from "@/queries/image-counts-query";
import type { ImageListOptions } from "@/queries/images-query";
import { tagsQueryKey, loadTags } from "@/queries/tags-query";

type Props = {
  /** 一覧に表示する条件。 */
  options: ImageListOptions;
  /** 一覧の条件を変える操作。 */
  onChange: ChangeImageFilter;
  /** タグの条件を解除して先頭のチップに戻る操作。 */
  onClear: () => void;
  /** 条件の解除後に focus を戻すボタン。 */
  all: RefObject<HTMLButtonElement | null>;
};

/** 画像一覧のタグ、状態別の枚数と並び順を表示する。 */
export const ImageFilters = ({
  options,
  onChange,
  onClear,
  all,
}: Props): ReactNode => {
  const t = useTranslate();
  const { api } = useAppContext();

  const tags = useApiQuery({
    key: tagsQueryKey(),
    load: () => loadTags(api),
  });

  const filter = { tags: options.tags };

  const query = useApiQuery({
    key: [...IMAGE_COUNTS_KEY, filter],
    load: () => loadImageCounts(api, filter),
  });

  const counts = query._tag === "Loaded" ? query.data : undefined;

  const [lastCounts, setLastCounts] =
    useState<ApiOutputs["admin"]["images"]["counts"]>();

  if (counts && counts !== lastCounts) setLastCounts(counts);

  const failed = tags._tag === "Failed" ? tags : query;

  const error = failed._tag === "Failed" && (
    <ErrorState
      layout="inline"
      level={2}
      title={t("imageFilter.failed")}
      isRetrying={failed.isRetrying}
      onRetry={failed.retry}
    />
  );

  const waitingForCounts =
    query._tag === "Loading" || (query._tag === "Failed" && query.isRetrying);

  const pickTag = (condition: TagCondition) => {
    onChange((current) => ({
      ...current,
      tags: toggleTag(current.tags, condition),
    }));
  };

  const selected = Array.isArray(options.tags) ? options.tags : [];
  const multiple = selected.length > 1;

  const total = lastCounts?.total;
  const untagged = lastCounts?.untagged;
  let rail: ReactNode;

  if (tags._tag === "Loaded" && total !== undefined && untagged !== undefined) {
    rail = (
      <TagFilter
        tags={tags.data.tags.map(({ id, name, pinned, imageCount }) => ({
          id,
          name,
          pinned,
          count: imageCount,
        }))}
        selected={options.tags}
        total={total}
        untagged={untagged}
        countLabel={(count) => t("imageFilter.count", { count })}
        onPick={pickTag}
        onClear={onClear}
        allRef={all}
      />
    );
  }

  const showFilters = multiple
    ? tags._tag === "Loaded" && total !== undefined
    : tags._tag !== "Failed" && (lastCounts !== undefined || waitingForCounts);

  const statuses =
    multiple || query._tag === "Failed" ? undefined : lastCounts?.byStatus;

  const matchCounts = total === undefined ? undefined : { counts, total };

  const conditions = (
    <FilterConditions
      multiple={multiple}
      match={options.match}
      order={options.order}
      statuses={statuses}
      loadingStatuses={!multiple && waitingForCounts}
      onClear={onClear}
      onChange={onChange}
    />
  );

  return (
    <FilterBand>
      {showFilters && (
        <>
          <TagRailSlot>{rail}</TagRailSlot>
          <MatchCountsContext value={matchCounts}>
            {conditions}
          </MatchCountsContext>
        </>
      )}
      {error}
    </FilterBand>
  );
};
