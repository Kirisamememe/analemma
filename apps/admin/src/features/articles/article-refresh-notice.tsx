import type { ReactNode } from "react";

import { useAppContext } from "@/api/app-context";
import { useApiQuery } from "@/api/server-state/server-state";
import { RefreshFailureNotice } from "@/components/states/refresh-failure-notice";
import { ARTICLE_PAGE_KEYS } from "@/features/articles/queries/article-page-keys";
import { ALL_ARTICLES_KEY } from "@/queries/article-list-keys";
import { loadAllArticles } from "@/queries/articles-query";

/** 記事の一覧を出している間だけ、最新を取得できなかったことを伝える知らせ。 */
export const ArticleRefreshNotice = (): ReactNode => {
  const { api } = useAppContext();

  const articles = useApiQuery({
    key: ALL_ARTICLES_KEY,
    load: () => loadAllArticles(api),
  });

  return (
    articles._tag === "Loaded" && (
      <RefreshFailureNotice keys={ARTICLE_PAGE_KEYS} />
    )
  );
};
