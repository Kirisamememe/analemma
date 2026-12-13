import { useNavigate } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { VStack } from "@analemma/ui/layout";

import { PageHeader } from "@/components/page-header/ui/page-header";
import { PageContainer } from "@/components/shell/ui/page-container";
import { PageModulesSection } from "@/features/page-modules/list/page-modules-section";

/** ページモジュールを一覧する画面。 */
export const PageModulesPage = (): ReactNode => {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const create = (): void => {
    void navigate({ to: "/page-modules/new" });
  };

  return (
    <PageContainer width="form">
      <VStack gap={8}>
        <PageHeader
          description={t("pageModules.description")}
          title={t("pageModules.title")}
        />
        <PageModulesSection
          onCreate={create}
          onEdit={(id) => {
            void navigate({ to: "/page-modules/$id", params: { id } });
          }}
        />
      </VStack>
    </PageContainer>
  );
};
