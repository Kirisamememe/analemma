import { type ReactNode, type RefObject, useMemo } from "react";

import { Stack } from "@analemma/ui/layout";

import { ArticleFilters } from "./article-filters";
import {
  type ArticleListOptions,
  type ChangeArticleList,
  filterAndSortArticles,
  isArticleFiltered,
} from "./logic/article-filter";
import {
  ARTICLES_QUERY_KEY,
  type ArticleSummary,
  loadArticles,
} from "./queries/articles-query";
import { ArticleList } from "./ui/article-list";

import { useAppContext } from "@/api/app-context";
import { useApiQuery } from "@/api/server-state/server-state";
import { QueryContent } from "@/components/query-content";
import { useTranslate } from "@/i18n/use-translate";
import { loadTags, type Tag, tagsQueryKey } from "@/queries/tags-query";

const NO_ARTICLES: readonly ArticleSummary[] = [];
const NO_TAGS: readonly Tag[] = [];

type Props = {
  /** 選んでいる並び順と、状態とタグの絞り込み。 */
  options: ArticleListOptions;
  /** 記事を開く行き先を作る関数。 */
  hrefOf: (id: string) => string;
  /** 一覧の条件を選び直す関数。 */
  onChange: ChangeArticleList;
  /** 条件の解除後に focus を戻すボタン。 */
  allRef: RefObject<HTMLButtonElement | null>;
};

/** 下書きでない記事を、状態とタグで絞り込み、並び順を選んで出す欄。 */
export const ArticleListSection = ({
  options,
  hrefOf,
  onChange,
  allRef,
}: Props): ReactNode => {
  const t = useTranslate();
  const { api } = useAppContext();

  const articles = useApiQuery({
    key: ARTICLES_QUERY_KEY,
    load: () => loadArticles(api),
  });

  const tags = useApiQuery({ key: tagsQueryKey(), load: () => loadTags(api) });
  const tagList = tags._tag === "Loaded" ? tags.data.tags : NO_TAGS;

  const pinnedTagIds = useMemo(
    (): ReadonlySet<string> =>
      new Set(tagList.filter(({ pinned }) => pinned).map(({ id }) => id)),
    [tagList],
  );

  const rows = filterAndSortArticles(
    articles._tag === "Loaded" ? articles.data.articles : NO_ARTICLES,
    options,
  );

  const focusAll = () => {
    allRef.current?.focus();
  };

  const showAll = () => {
    onChange(({ order: currentOrder }) => ({ order: currentOrder }));
    allRef.current?.focus();
  };

  return (
    <Stack gap={4}>
      <ArticleFilters
        allRef={allRef}
        options={options}
        onChange={onChange}
        onClear={showAll}
      />
      <QueryContent
        query={articles}
        loading="list"
        failedTitle={t("articles.loadFailed")}
        level={2}
      >
        {() => (
          <ArticleList
            articles={rows}
            filtered={isArticleFiltered(options)}
            hrefOf={hrefOf}
            order={options.order ?? "written"}
            pinnedTagIds={pinnedTagIds}
            onLastRemoved={focusAll}
            onShowAll={showAll}
          />
        )}
      </QueryContent>
    </Stack>
  );
};
