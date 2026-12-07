import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { VStack } from "@analemma/ui/layout";

import { PageHeader } from "@/components/page-header/ui/page-header";
import { PageContainer } from "@/components/shell/ui/page-container";
import { DeployTokensSection } from "@/features/deploy-tokens/deploy-tokens-section";

/** デプロイ用のトークンを発行し、取り消す画面。 */
export const DeployTokensPage = (): ReactNode => {
  const { t } = useTranslation();

  return (
    <PageContainer width="form">
      <VStack gap={8}>
        <PageHeader
          description={t("deployTokens.description")}
          title={t("deployTokens.title")}
        />
        <DeployTokensSection />
      </VStack>
    </PageContainer>
  );
};
