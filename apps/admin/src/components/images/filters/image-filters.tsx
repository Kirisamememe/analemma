import { type ReactNode, type RefObject, useState } from "react";

import { FilterConditions, type ChangeImageFilter } from "./filter-conditions";
import {
  availableImageCounts,
  type CountedImages,
} from "./logic/available-image-counts";
import { type FilteredList, filterBandView } from "./logic/filter-band-view";
import { filterFailure } from "./logic/filter-failure";
import { isImageFiltered } from "./logic/image-filter";

import { useAppContext } from "@/api/app-context";
import { useApiQuery } from "@/api/server-state/server-state";
import { useSharedApiData } from "@/api/server-state/use-shared-api-data";
import { countTags } from "@/components/list-filters/logic/tag-choices";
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
import {
  IMAGE_PICKER_COUNTS_KEY,
  IMAGE_PICKER_TAGS_KEY,
  type ImageListOptions,
} from "@/queries/images-query";
import { loadTags, tagsKey } from "@/queries/tags-query";

const NO_COUNTS: CountedImages["counts"]["byTag"] = [];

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
  /** 公開中の画像だけを選ぶ Dialog に出すか。 */
  publishedOnly?: boolean;
  /** 絞り込む一覧の状態。 */
  list: FilteredList;
};

/** 画像一覧のタグ、状態別の枚数と並び順を表示する。 */
export const ImageFilters = ({
  options,
  publishedOnly = false,
  list,
  onChange,
  onClear,
  all,
}: Props): ReactNode => {
  const t = useTranslate();
  const { api } = useAppContext();

  const tags = useApiQuery({
    key: publishedOnly ? IMAGE_PICKER_TAGS_KEY : tagsKey("images"),
    load: () => loadTags(api, "images"),
  });

  const { tags: selectedTags, match, statuses } = options;
  const filter = { tags: selectedTags, match, statuses };

  const query = useApiQuery({
    key: [
      ...(publishedOnly ? IMAGE_PICKER_COUNTS_KEY : IMAGE_COUNTS_KEY),
      filter,
    ],
    load: () => loadImageCounts(api, { ...filter, publishedOnly }),
  });

  const counts = query._tag === "Loaded" ? query.data : undefined;

  const [last, setLast] = useState<CountedImages>();

  if (counts && counts !== last?.counts) setLast({ filter, counts });

  const byTag = useSharedApiData(last?.counts.byTag ?? NO_COUNTS); // 条件を選び直しても、枚数が同じならチップを再レンダリングしない

  const failure = filterFailure(tags, query);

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
        tags={countTags(
          tags.data.tags,
          new Map(byTag.map(({ tagId, count }) => [tagId, count])),
        )}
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

  const view = filterBandView({
    list,
    tags: tags._tag,
    hasFailed: failure !== undefined,
    isCounted: last !== undefined,
    isEmpty: !filtered && total === 0,
    hasMultipleTags: multiple,
  });

  if (view._tag === "Skeleton") return <FilterBandSkeleton />;

  if (view._tag === "Hidden") return null;

  const error = view.showsFailure && failure && (
    <TagRailError
      title={t(
        failure.tags ? "listFilter.tagsFailed" : "imageFilter.countsFailed",
      )}
      isRetrying={failure.isRetrying}
      onRetry={failure.retry}
    />
  );

  const { byStatus, pendingStatuses, matchCounts, previousSummary } =
    availableImageCounts(filter, { last, loading: query._tag === "Loading" });

  const conditions = (
    <FilterConditions
      publishedOnly={publishedOnly}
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
      {view.showsRail ? rail : error}
      {view.showsConditions && conditions}
      {view.showsRail && error}
    </FilterBand>
  );
};
