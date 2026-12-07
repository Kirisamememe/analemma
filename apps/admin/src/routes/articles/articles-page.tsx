import { useNavigate, useRouter, useSearch } from "@tanstack/react-router";
import { type ReactNode, useRef } from "react";
import { useTranslation } from "react-i18next";

import { HStack, VStack } from "@analemma/ui/layout";
import { Button } from "@analemma/ui/primitives/button";

import { articleSearch } from "./logic/article-search";

import { PageHeader } from "@/components/page-header/ui/page-header";
import { PageContainer } from "@/components/shell/ui/page-container";
import { ArticleListSection } from "@/features/articles/article-list-section";
import { DraftsSection } from "@/features/articles/drafts-section";
import type { ChangeArticleList } from "@/features/articles/logic/article-filter";
import { ManageTagsLink } from "@/features/tags/ui/manage-tags-link";

const writeArticle = (): void => undefined; // TODO: 記事を作り、編集の画面を開く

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
    router.buildLocation({ to: "/articles", hash: id }).href; // TODO: 記事の編集の画面を開く

  const focusAll = () => {
    allRef.current?.focus();
  };

  const actions = (
    <HStack gap={3}>
      <ManageTagsLink
        href={router.buildLocation({ to: "/tags" }).href}
        label={t("tagManager.manage")}
      />
      <Button tone="primary" icon="plus" onPress={writeArticle}>
        {t("articles.write")}
      </Button>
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
