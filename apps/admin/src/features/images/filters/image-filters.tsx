import { type ReactNode, type RefObject, useState } from "react";

import { FilterConditions } from "./filter-conditions";
import { type FilterChoice, FilterPicker } from "./filter-picker";

import type { ApiOutputs } from "@/api/api-types";
import { useAppContext } from "@/api/app-context";
import { useApiQuery } from "@/api/server-state/server-state";
import { ErrorState } from "@/components/states/ui/error-state";
import { LibraryBand } from "@/features/images/ui/tags/library-band";
import { TagChoice } from "@/features/images/ui/tags/tag-choice";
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
  onChange: (options: ImageListOptions) => void;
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

  const filter = { tags: options.tags, match: options.match };

  const query = useApiQuery({
    key: [...IMAGE_COUNTS_KEY, filter],
    load: () => loadImageCounts(api, filter),
  });

  const counts = query._tag === "Loaded" ? query.data : undefined;

  const [totals, setTotals] =
    useState<
      Pick<ApiOutputs["admin"]["images"]["counts"], "total" | "untagged">
    >();

  if (
    counts &&
    (counts.total !== totals?.total || counts.untagged !== totals.untagged)
  ) {
    setTotals({ total: counts.total, untagged: counts.untagged });
  }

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

  if (tags._tag !== "Loaded" || totals === undefined) return error;

  const selected = Array.isArray(options.tags) ? options.tags : [];
  const untagged = options.tags === "untagged";

  const choices: FilterChoice[] = [
    {
      id: "untagged",
      name: t("imageFilter.untagged"),
      count: totals.untagged,
      selected: untagged,
      onPick: () => {
        onChange({ ...options, tags: untagged ? [] : "untagged" });
      },
    },
    ...tags.data.tags.map(({ id, name, imageCount }) => ({
      id,
      name,
      count: imageCount,
      selected: selected.includes(id),
      onPick: () => {
        const ids = selected.includes(id)
          ? selected.filter((tag) => tag !== id)
          : [...selected, id];

        onChange({ ...options, tags: ids });
      },
    })),
  ];

  const chips = [
    {
      id: "all",
      name: t("imageFilter.all"),
      count: totals.total,
      selected: options.tags === undefined,
      onPick: onClear,
    },
    ...choices,
  ];

  return (
    <LibraryBand variant="toolbar">
      <TagRail
        title={t("imageFilter.tags")}
        moreLabel={t("imageFilter.more")}
        expandLabel={t("imageFilter.expand")}
        collapseLabel={t("imageFilter.collapse")}
        options={
          <FilterPicker
            choices={choices}
            searchable={tags.data.tags.length >= 7}
          />
        }
        chips={chips.map(({ id, name, count, selected: pressed, onPick }) => (
          <TagChoice
            key={id}
            ref={id === "all" ? all : null}
            name={name}
            count={count}
            selected={pressed}
            description={t("imageFilter.count", { count })}
            onChange={onPick}
          />
        ))}
      />
      <FilterConditions
        options={options}
        counts={counts}
        onClear={onClear}
        onChange={onChange}
      />
      {error}
    </LibraryBand>
  );
};
