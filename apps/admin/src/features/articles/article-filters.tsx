import { type ReactNode, type RefObject, useMemo } from "react";

import type { ArticleListStatus } from "@analemma/contract";

import {
  countArticleConditions,
  countArticleTags,
} from "./logic/article-counts";
import type {
  ArticleListOptions,
  ChangeArticleList,
} from "./logic/article-filter";
import {
  ARTICLES_QUERY_KEY,
  type ArticleSummary,
  loadArticles,
} from "./queries/articles-query";
import type { ArticleOrder } from "./ui/article-list";

import { useAppContext } from "@/api/app-context";
import { useApiQuery } from "@/api/server-state/server-state";
import {
  FilterPopover,
  type TagMatch,
  type TagMatchControl,
} from "@/components/list-filters/filter-popover";
import {
  type TagCondition,
  toggleTag,
} from "@/components/list-filters/logic/tag-selection";
import { TagFilter } from "@/components/list-filters/tag-filter";
import { FilterBand } from "@/components/list-filters/ui/filter-band";
import { ListConditions } from "@/components/list-filters/ui/list-conditions";
import { ListOrder } from "@/components/list-filters/ui/list-order";
import { TagRailSlot } from "@/components/list-filters/ui/tag-rail-slot";
import { ErrorState } from "@/components/states/ui/error-state";
import { useTranslate } from "@/i18n/use-translate";
import { loadTags, type Tag, tagsQueryKey } from "@/queries/tags-query";

const NO_ARTICLES: readonly ArticleSummary[] = [];
const NO_TAGS: readonly Tag[] = [];
const NO_STATUSES: readonly ArticleListStatus[] = [];

type Props = {
  /** 選んでいる並び順と、状態とタグの絞り込み。 */
  options: ArticleListOptions;
  /** 一覧の条件を選び直す関数。 */
  onChange: ChangeArticleList;
  /** 絞り込みをまとめて解除する操作。 */
  onClear: () => void;
  /** 条件の解除後に focus を戻すボタン。 */
  allRef: RefObject<HTMLButtonElement | null>;
};

/** 記事の一覧の、タグ・状態・一致条件・並び順を選ぶ帯。 */
export const ArticleFilters = ({
  options,
  onChange,
  onClear,
  allRef,
}: Props): ReactNode => {
  const t = useTranslate();
  const { api } = useAppContext();

  const articles = useApiQuery({
    key: ARTICLES_QUERY_KEY,
    load: () => loadArticles(api),
  });

  const tags = useApiQuery({ key: tagsQueryKey(), load: () => loadTags(api) });

  const loadedArticles =
    articles._tag === "Loaded" ? articles.data.articles : undefined;

  const loadedTags = tags._tag === "Loaded" ? tags.data.tags : undefined;
  const summaries = loadedArticles ?? NO_ARTICLES;
  const tagList = loadedTags ?? NO_TAGS;

  const {
    order: rawOrder,
    statuses: selectedStatuses,
    tags: selectedTags,
    match,
  } = options;

  const order: ArticleOrder = rawOrder ?? "written";
  const tagCounts = useMemo(() => countArticleTags(summaries), [summaries]);

  const countedTags = useMemo(
    () =>
      tagList.map(({ id, name, pinned }) => ({
        id,
        name,
        pinned,
        count: tagCounts.byTag.get(id) ?? 0,
      })),
    [tagList, tagCounts],
  );

  const conditions = useMemo(
    () =>
      loadedArticles === undefined
        ? undefined
        : countArticleConditions(loadedArticles, {
            tags: selectedTags,
            match,
            statuses: selectedStatuses,
          }),
    [loadedArticles, selectedTags, match, selectedStatuses],
  );

  const filtered = selectedStatuses !== undefined || selectedTags !== undefined;
  const multiple = Array.isArray(selectedTags) && selectedTags.length > 1;
  const ready = loadedArticles !== undefined && loadedTags !== undefined;
  const countLabel = (count: number) => t("articles.count", { count });

  const pickTag = (condition: TagCondition) => {
    onChange((current) => ({
      ...current,
      tags: toggleTag(current.tags, condition),
    }));
  };

  const clearTags = () => {
    onChange(({ order: currentOrder, statuses }) => ({
      order: currentOrder,
      statuses,
    }));
  };

  const statuses = [
    {
      status: "published" as const,
      label: t("articles.published"),
      count: conditions?.byStatus.published,
    },
    {
      status: "unpublished" as const,
      label: t("articles.unpublished"),
      count: conditions?.byStatus.unpublished,
    },
  ];

  const orders = [
    { value: "written" as const, label: t("articles.writtenOrder") },
    { value: "published" as const, label: t("articles.publishedOrder") },
  ];

  const matchControl: TagMatchControl | undefined = multiple
    ? {
        match: match ?? "any",
        counts: conditions?.byMatch ?? {},
        onMatch: (next: TagMatch) => {
          onChange((current) => ({ ...current, match: next }));
        },
      }
    : undefined;

  return (
    <FilterBand>
      <TagRailSlot>
        {ready && (
          <TagFilter
            tags={countedTags}
            selected={selectedTags}
            total={tagCounts.total}
            untagged={tagCounts.untagged}
            countLabel={countLabel}
            onPick={pickTag}
            onClear={clearTags}
            allRef={allRef}
          />
        )}
      </TagRailSlot>
      {tags._tag === "Failed" && (
        <ErrorState
          isRetrying={tags.isRetrying}
          layout="inline"
          level={2}
          title={t("articles.tagsLoadFailed")}
          onRetry={tags.retry}
        />
      )}
      <ListConditions
        filters={
          <FilterPopover
            statuses={statuses}
            selection={{
              selected: selectedStatuses ?? NO_STATUSES,
              onSelect: (next) => {
                onChange((current) => ({ ...current, statuses: next }));
              },
            }}
            countLabel={countLabel}
            tags={matchControl}
            filtered={filtered}
            onClear={onClear}
          />
        }
        order={
          <ListOrder
            label={t("articles.order")}
            options={orders}
            value={order}
            onChange={(value) => {
              onChange((current) => ({
                ...current,
                order: value === "published" ? "published" : undefined,
              }));
            }}
          />
        }
      />
    </FilterBand>
  );
};
