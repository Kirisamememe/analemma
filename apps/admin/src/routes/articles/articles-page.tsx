import { useNavigate, useRouter, useSearch } from "@tanstack/react-router";
import { type ReactNode, useRef } from "react";
import { useTranslation } from "react-i18next";

import { HStack, VStack } from "@analemma/ui/layout";

import { articleSearch } from "./logic/article-search";

import { PageHeader } from "@/components/page-header/ui/page-header";
import { PageContainer } from "@/components/shell/ui/page-container";
import { RefreshFailureNotice } from "@/components/states/refresh-failure-notice";
import { ArticleListSection } from "@/features/articles/article-list-section";
import { DraftsSection } from "@/features/articles/drafts-section";
import type { ChangeArticleList } from "@/features/articles/logic/article-filter";
import { WriteArticleButton } from "@/features/articles/write-article-button";
import { ManageTagsLink } from "@/features/tags/ui/manage-tags-link";
import {
  ARTICLES_QUERY_KEY,
  DRAFTS_QUERY_KEY,
} from "@/queries/article-list-keys";
import { tagsQueryKey } from "@/queries/tags-query";

const QUERY_KEYS = [ARTICLES_QUERY_KEY, DRAFTS_QUERY_KEY, tagsQueryKey()];

/** 下書きの棚と、記事の一覧の画面。 */
export const ArticlesPage = (): ReactNode => {
  const { t } = useTranslation();
  const search = useSearch({ from: "/signed-in/articles" });
  const allRef = useRef<HTMLButtonElement>(null);
  const navigate = useNavigate();
  const router = useRouter();

  const change: ChangeArticleList = (update) => {
    void navigate({
      from: "/articles",
      to: "/articles",
      search: (current) => articleSearch(update(current)),
      replace: true,
      resetScroll: false,
    });
  };

  const articleHref = (id: string): string =>
    router.buildLocation({ to: "/articles/$id", params: { id } }).href;

  const focusAll = () => {
    allRef.current?.focus();
  };

  const actions = (
    <HStack gap={3}>
      <ManageTagsLink
        href={router.buildLocation({ to: "/tags" }).href}
        label={t("tagManager.manage")}
      />
      <WriteArticleButton
        onCreated={(id) => {
          void navigate({ to: "/articles/$id", params: { id } });
        }}
      />
    </HStack>
  );

  return (
    <PageContainer width="page">
      <VStack gap={8}>
        <PageHeader
          actions={actions}
          description={t("articles.description")}
          title={t("articles.title")}
        />
        <RefreshFailureNotice keys={QUERY_KEYS} onRestoreFocus={focusAll} />
        <DraftsSection hrefOf={articleHref} onLastRemoved={focusAll} />
        <ArticleListSection
          allRef={allRef}
          hrefOf={articleHref}
          options={search}
          onChange={change}
        />
      </VStack>
    </PageContainer>
  );
};
