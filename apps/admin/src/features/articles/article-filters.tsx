import type { ReactNode, RefObject } from "react";

import { ArticleConditions } from "./article-conditions";
import { countArticleTags, sortArticleTags } from "./logic/article-counts";
import {
  type ArticleListOptions,
  type ChangeArticleList,
  isArticleFiltered,
} from "./logic/article-filter";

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
import { ALL_ARTICLES_KEY } from "@/queries/article-list-keys";
import { loadAllArticles } from "@/queries/articles-query";
import { loadTags, tagsQueryKey } from "@/queries/tags-query";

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
    key: ALL_ARTICLES_KEY,
    load: () => loadAllArticles(api),
  });

  const tags = useApiQuery({ key: tagsQueryKey(), load: () => loadTags(api) });

  const loadedArticles =
    articles._tag === "Loaded" ? articles.data.articles : undefined;

  const empty = !isArticleFiltered(options) && loadedArticles?.length === 0;

  if (tags._tag !== "Failed") {
    if (articles._tag === "Failed" || empty) return null;

    if (articles._tag === "Loading" || tags._tag === "Loading") {
      return <FilterBandSkeleton />;
    }
  }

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

  let rail: ReactNode;

  if (loadedArticles !== undefined && tags._tag === "Loaded") {
    const tagCounts = countArticleTags(loadedArticles);

    rail = (
      <TagFilter
        tags={sortArticleTags(tags.data.tags, tagCounts.byTag)}
        selected={options.tags}
        total={tagCounts.total}
        untagged={tagCounts.untagged}
        countLabel={(count) => t("articles.count", { count })}
        onPick={pickTag}
        onClear={clearTags}
        allRef={allRef}
      />
    );
  }

  const shownArticles = empty ? undefined : loadedArticles;

  return (
    <FilterBand>
      {rail}
      {tags._tag === "Failed" && (
        <TagRailError
          isRetrying={tags.isRetrying}
          title={t("listFilter.tagsFailed")}
          onRetry={tags.retry}
        />
      )}
      {shownArticles && (
        <ArticleConditions
          articles={shownArticles}
          options={options}
          onChange={onChange}
          onClear={onClear}
        />
      )}
    </FilterBand>
  );
};
