import { type ReactNode, type RefObject, useState } from "react";

import { FilterChip } from "./filter-chip";
import { FilterConditions, type ChangeImageFilter } from "./filter-conditions";
import { type FilterChoice, FilterPicker } from "./filter-picker";
import { filterableTags, vanishingTagIds } from "./logic/filterable-tags";
import { MatchCountsContext } from "./match-counts-context";

import type { ApiOutputs } from "@/api/api-types";
import { useAppContext } from "@/api/app-context";
import { useApiQuery } from "@/api/server-state/server-state";
import { ErrorState } from "@/components/states/ui/error-state";
import { LibraryBand } from "@/features/images/ui/tags/library-band";
import { TagRail } from "@/features/images/ui/tags/tag-rail";
import { useTranslate } from "@/i18n/use-translate";
import {
  IMAGE_COUNTS_KEY,
  loadImageCounts,
} from "@/queries/image-counts-query";
import { imageTagsQueryKey, loadImageTags } from "@/queries/image-tags-query";
import type { ImageListOptions } from "@/queries/images-query";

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
    key: imageTagsQueryKey(),
    load: () => loadImageTags(api),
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

  const pickTag = (id: string) => {
    onChange((current) => {
      if (id === "untagged") {
        return {
          ...current,
          tags: current.tags === "untagged" ? [] : "untagged",
        };
      }

      const ids = Array.isArray(current.tags) ? current.tags : [];

      const nextTags = ids.includes(id)
        ? ids.filter((tag) => tag !== id)
        : [...ids, id];

      return { ...current, tags: nextTags };
    });
  };

  const pickVanishingTag = (id: string) => {
    pickTag(id);
    all.current?.focus();
  };

  const selected = Array.isArray(options.tags) ? options.tags : [];
  const multiple = selected.length > 1;

  const total = lastCounts?.total;
  const untagged = lastCounts?.untagged;
  let rail: ReactNode;

  if (tags._tag === "Loaded" && total !== undefined && untagged !== undefined) {
    const shown = filterableTags(tags.data.tags, selected);
    const vanishing = vanishingTagIds(shown, selected);

    const pickerOf = (id: string) => {
      if (id === "all") return onClear;

      return vanishing.has(id) ? pickVanishingTag : pickTag;
    };

    const choices: FilterChoice[] = [
      {
        id: "untagged",
        name: t("imageFilter.untagged"),
        count: untagged,
        selected: options.tags === "untagged",
      },
      ...shown.map(({ id, name, imageCount }) => ({
        id,
        name,
        count: imageCount,
        selected: selected.includes(id),
      })),
    ];

    const chips = [
      {
        id: "all",
        name: t("imageFilter.all"),
        count: total,
        selected: options.tags === undefined,
      },
      ...choices,
    ];

    rail = (
      <TagRail
        title={t("imageFilter.tags")}
        moreLabel={t("imageFilter.more")}
        expandLabel={t("imageFilter.expand")}
        collapseLabel={t("imageFilter.collapse")}
        options={
          <FilterPicker
            choices={choices}
            searchable={shown.length >= 7}
            onPick={pickTag}
          />
        }
        chips={chips.map((chip) => (
          <FilterChip
            key={chip.id}
            id={chip.id}
            name={chip.name}
            count={chip.count}
            selected={chip.selected}
            ref={chip.id === "all" ? all : null}
            onPick={pickerOf(chip.id)}
          />
        ))}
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
    <LibraryBand variant="toolbar">
      {showFilters && (
        <>
          <LibraryBand variant="tagRailSlot">{rail}</LibraryBand>
          <MatchCountsContext value={matchCounts}>
            {conditions}
          </MatchCountsContext>
        </>
      )}
      {error}
    </LibraryBand>
  );
};
