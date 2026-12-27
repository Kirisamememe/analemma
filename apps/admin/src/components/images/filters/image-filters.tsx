import { type ReactNode, type RefObject, useState } from "react";

import { FilterConditions, type ChangeImageFilter } from "./filter-conditions";
import {
  availableImageCounts,
  type CountedImages,
} from "./logic/available-image-counts";
import { filterFailure } from "./logic/filter-failure";
import { isImageFiltered } from "./logic/image-filter";

import { useAppContext } from "@/api/app-context";
import { useApiQuery } from "@/api/server-state/server-state";
import {
  type TagCondition,
  toggleTag,
} from "@/components/list-filters/logic/tag-selection";
import { TagFilter } from "@/components/list-filters/tag-filter";
import { FilterBand } from "@/components/list-filters/ui/filter-band";
import { FilterBandSkeleton } from "@/components/list-filters/ui/filter-band-skeleton";
import { TagRailError } from "@/components/list-filters/ui/tag-rail/tag-rail-error";
import { useTranslate } from "@/i18n/use-translate";
import {
  IMAGE_COUNTS_KEY,
  loadImageCounts,
} from "@/queries/image-counts-query";
import type { ImageListOptions, ImageScope } from "@/queries/images-query";
import { tagsQueryKey, loadTags } from "@/queries/tags-query";

const WHOLE_LIBRARY: ImageScope = {};

/** 絞り込みの帯から、一覧の条件を選び直す操作。 */
export type ImageFilterActions = {
  /** 一覧の条件を変える操作。 */
  onChange: ChangeImageFilter;
  /** 絞り込みを解除して先頭のチップに戻る操作。 */
  onClear: () => void;
  /** 条件の解除後に focus を戻すボタン。 */
  all: RefObject<HTMLButtonElement | null>;
};

type Props = ImageFilterActions & {
  /** 一覧に表示する条件。 */
  options: ImageListOptions;
  /** 一覧と枚数の対象にする画像の範囲。 */
  scope?: ImageScope;
  /** 絞り込む一覧が、最初の結果を出したか。 */
  listReady: boolean;
  /** 絞り込む一覧を読み込めなかったか。 */
  listFailed: boolean;
};

/** 画像一覧のタグ、状態別の枚数と並び順を表示する。 */
export const ImageFilters = ({
  options,
  scope = WHOLE_LIBRARY,
  listReady,
  listFailed,
  onChange,
  onClear,
  all,
}: Props): ReactNode => {
  const t = useTranslate();
  const { api } = useAppContext();

  const tags = useApiQuery({
    key: tagsQueryKey(scope),
    load: () => loadTags(api, scope),
  });

  const { tags: selectedTags, match, statuses } = options;
  const filter = { tags: selectedTags, match, statuses };

  const query = useApiQuery({
    key: [...IMAGE_COUNTS_KEY, { ...filter, ...scope }],
    load: () => loadImageCounts(api, { ...filter, ...scope }),
  });

  const counts = query._tag === "Loaded" ? query.data : undefined;

  const [last, setLast] = useState<CountedImages>();

  if (counts && counts !== last?.counts) setLast({ filter, counts });

  const failure = filterFailure(tags, query);

  const error = failure && !listFailed && (
    <TagRailError
      title={t(
        failure.tags ? "listFilter.tagsFailed" : "imageFilter.countsFailed",
      )}
      isRetrying={failure.isRetrying}
      onRetry={failure.retry}
    />
  );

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

  const filtered = isImageFiltered(options);
  const empty = !filtered && total === 0;

  if (!listReady) return <FilterBandSkeleton />;

  if (failure === undefined) {
    if (rail === undefined) return listFailed ? null : <FilterBandSkeleton />;

    if (empty) return null;
  }

  const showFilters =
    last !== undefined && (multiple ? tags._tag === "Loaded" : !empty);

  if (listFailed && !showFilters) return null;

  const shownRail = showFilters ? rail : undefined;

  const { byStatus, pendingStatuses, matchCounts, previousSummary } =
    availableImageCounts(filter, { last, loading: query._tag === "Loading" });

  const conditions = (
    <FilterConditions
      excludesUnpublished={scope.excludesUnpublished}
      multiple={multiple}
      match={options.match}
      matchCounts={matchCounts}
      order={options.order}
      byStatus={byStatus}
      pendingStatuses={pendingStatuses}
      previousSummary={previousSummary}
      selected={statuses}
      filtered={filtered}
      onClear={onClear}
      onChange={onChange}
    />
  );

  return (
    <FilterBand>
      {shownRail ?? error}
      {showFilters && conditions}
      {shownRail !== undefined && error}
    </FilterBand>
  );
};
