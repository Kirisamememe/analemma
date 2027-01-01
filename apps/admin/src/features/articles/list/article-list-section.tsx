import { type ReactNode, useRef, useState } from "react";

import { VStack } from "@analemma/ui/layout";

import { ArticleFilters } from "./article-filters";
import { ArticleList } from "./article-list";
import { DeleteArticleDialog } from "./delete-article-dialog";
import type { ArticleDeletion } from "./hooks/use-delete-article";
import { usePinnedTagIds } from "./hooks/use-pinned-tag-ids";
import {
  type ArticleListOptions,
  type ChangeArticleList,
  filterAndSortArticles,
  isArticleFiltered,
} from "./logic/article-filter";

import { useAppContext } from "@/api/app-context";
import { useApiQuery } from "@/api/server-state/server-state";
import { ListErrorState } from "@/components/states/list-error-state";
import { LoadingState } from "@/components/states/ui/loading-state";
import { ARTICLE_PAGE_KEYS } from "@/features/articles/queries/article-page-keys";
import { useTranslate } from "@/i18n/use-translate";
import { ALL_ARTICLES_KEY } from "@/queries/article-list-keys";
import { type ArticleSummary, loadAllArticles } from "@/queries/articles-query";

const NO_ARTICLES: readonly ArticleSummary[] = [];

type Props = {
  /** 選んでいる並び順と、状態とタグの絞り込み。 */
  options: ArticleListOptions;
  /** 記事を開く行き先を作る関数。 */
  hrefOf: (id: string) => string;
  /** 一覧の条件を選び直す関数。 */
  onChange: ChangeArticleList;
};

/** 下書きでない記事を、状態とタグで絞り込み、並び順を選んで出す欄。 */
export const ArticleListSection = ({
  options,
  hrefOf,
  onChange,
}: Props): ReactNode => {
  const t = useTranslate();
  const { api } = useAppContext();
  const allRef = useRef<HTMLButtonElement>(null);
  const [deletion, setDeletion] = useState<ArticleDeletion>(); // Dialog を閉じても値を残し、閉じる animation の間も表示する
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [openCount, setOpenCount] = useState(0); // Dialog の key。前の記事の送信の状態を持ち越さない

  const articles = useApiQuery({
    key: ALL_ARTICLES_KEY,
    load: () => loadAllArticles(api),
  });

  const pinnedTagIds = usePinnedTagIds();

  const rows = filterAndSortArticles(
    articles._tag === "Loaded" ? articles.data.articles : NO_ARTICLES,
    options,
  );

  const showAll = () => {
    onChange(({ order: currentOrder }) => ({ order: currentOrder }));
    allRef.current?.focus();
  };

  const askDelete = ({ id, title, status }: ArticleSummary) => {
    setDeletion({ id, title, status });
    setIsDeleteOpen(true);
    setOpenCount((count) => count + 1);
  };

  return (
    <VStack gap={4}>
      <ArticleFilters
        allRef={allRef}
        options={options}
        onChange={onChange}
        onClear={showAll}
      />
      {articles._tag === "Loading" && (
        <LoadingState label={t("ui.loading")} layout="list" />
      )}
      {articles._tag === "Failed" && (
        <ListErrorState
          keys={ARTICLE_PAGE_KEYS}
          title={t("articles.loadFailed")}
        />
      )}
      {articles._tag === "Loaded" && (
        <ArticleList
          articles={rows}
          filtered={isArticleFiltered(options)}
          hrefOf={hrefOf}
          order={options.order ?? "written"}
          pinnedTagIds={pinnedTagIds}
          onDelete={askDelete}
          onShowAll={showAll}
        />
      )}
      {deletion !== undefined && (
        <DeleteArticleDialog
          deletion={deletion}
          isOpen={isDeleteOpen}
          key={openCount}
          onClose={() => {
            setIsDeleteOpen(false);
          }}
        />
      )}
    </VStack>
  );
};
