import { type ReactNode, type RefObject, useState } from "react";

import { FilterConditions, type ChangeImageFilter } from "./filter-conditions";
import {
  availableImageCounts,
  type CountedImages,
} from "./logic/available-image-counts";
import { isImageFiltered } from "./logic/image-filter";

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
  /** 絞り込みを解除して先頭のチップに戻る操作。 */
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

  const { tags: selectedTags, match, statuses } = options;
  const filter = { tags: selectedTags, match, statuses };

  const query = useApiQuery({
    key: [...IMAGE_COUNTS_KEY, filter],
    load: () => loadImageCounts(api, filter),
  });

  const counts = query._tag === "Loaded" ? query.data : undefined;

  const [last, setLast] = useState<CountedImages>();

  if (counts && counts !== last?.counts) setLast({ filter, counts });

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

  const clearTags = () => {
    onChange(({ order, statuses: currentStatuses }) => ({
      order,
      statuses: currentStatuses,
    }));
  };

  const selected = Array.isArray(options.tags) ? options.tags : [];
  const multiple = selected.length > 1;

  const total = last?.counts.total;
  const untagged = last?.counts.untagged;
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
        onClear={clearTags}
        allRef={all}
      />
    );
  }

  const showFilters = multiple
    ? tags._tag === "Loaded" && total !== undefined
    : tags._tag !== "Failed" && (last !== undefined || waitingForCounts);

  const filtered = isImageFiltered(options);

  if (failed._tag !== "Failed" && !filtered && total === 0) return null;

  const { byStatus, pendingStatuses, matchCounts, previousSummary } =
    availableImageCounts(filter, { last, loading: query._tag === "Loading" });

  const conditions = (
    <FilterConditions
      multiple={multiple}
      match={options.match}
      matchCounts={matchCounts}
      order={options.order}
      byStatus={byStatus}
      pendingStatuses={pendingStatuses}
      previousSummary={previousSummary}
      selected={statuses}
      loadingStatuses={waitingForCounts && last === undefined}
      filtered={filtered}
      onClear={onClear}
      onChange={onChange}
    />
  );

  return (
    <FilterBand>
      {showFilters && (
        <>
          <TagRailSlot>{rail}</TagRailSlot>
          {conditions}
        </>
      )}
      {error}
    </FilterBand>
  );
};
