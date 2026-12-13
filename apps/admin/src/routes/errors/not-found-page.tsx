import { useLocation } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { VStack } from "@analemma/ui/layout";
import { Text } from "@analemma/ui/typography";

import { PageHeader } from "@/components/page-header/ui/page-header";
import { AppShell } from "@/components/shell/ui/app-shell";
import { PageContainer } from "@/components/shell/ui/page-container";
import { RouteLink } from "@/routes/navigation/route-link";

/** 無いパスを開いたときの画面。 */
export const NotFoundPage = (): ReactNode => {
  const { t } = useTranslation();
  const { pathname } = useLocation();

  return (
    <AppShell>
      <PageContainer width="page">
        <VStack gap={4}>
          <PageHeader
            description={t("notFound.description", { path: pathname })}
            title={t("notFound.title")}
          />
          <Text>
            <RouteLink to="/">{t("notFound.backHome")}</RouteLink>
          </Text>
        </VStack>
      </PageContainer>
    </AppShell>
  );
};
