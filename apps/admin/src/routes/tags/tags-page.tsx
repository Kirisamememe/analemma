import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { VStack } from "@analemma/ui/layout";

import { PageHeader } from "@/components/page-header/ui/page-header";
import { PageContainer } from "@/components/shell/ui/page-container";
import { TagManager } from "@/features/tags/tag-manager";

/** タグの追加・名前の変更・固定・並べ替え・削除をする画面。 */
export const TagsPage = (): ReactNode => {
  const { t } = useTranslation();

  return (
    <PageContainer width="form">
      <VStack gap={8}>
        <PageHeader
          description={t("tagManager.description")}
          title={t("tagManager.title")}
        />
        <TagManager />
      </VStack>
    </PageContainer>
  );
};
