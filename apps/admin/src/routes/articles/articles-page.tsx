import { useNavigate, useRouter, useSearch } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { HStack, VStack } from "@analemma/ui/layout";

import { articleSearch } from "./logic/article-search";

import { PageHeader } from "@/components/page-header/ui/page-header";
import { PageContainer } from "@/components/shell/ui/page-container";
import { ManageTagsLink } from "@/components/tags/ui/manage-tags-link";
import { ArticleRefreshNotice } from "@/features/articles/article-refresh-notice";
import { ArticleListSection } from "@/features/articles/list/article-list-section";
import { DraftsSection } from "@/features/articles/list/drafts-section";
import type { ChangeArticleList } from "@/features/articles/list/logic/article-filter";
import { WriteArticleButton } from "@/features/articles/write-article-button";

/** 下書きの一覧と、記事の一覧を並べる画面。 */
export const ArticlesPage = (): ReactNode => {
  const { t } = useTranslation();
  const search = useSearch({ from: "/signed-in/articles" });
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
        <ArticleRefreshNotice />
        <DraftsSection hrefOf={articleHref} />
        <ArticleListSection
          hrefOf={articleHref}
          options={search}
          onChange={change}
        />
      </VStack>
    </PageContainer>
  );
};
