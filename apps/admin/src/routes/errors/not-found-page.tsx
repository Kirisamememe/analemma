import { useLocation } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { Center, Stack, Text } from "@analemma/ui/layout";

import { PageHeader } from "@/components/page-header/ui/page-header";
import { AppShell } from "@/components/shell/ui/app-shell";
import { RouteLink } from "@/routes/navigation/route-link";

/** 無いパスを開いたときの画面。 */
export const NotFoundPage = (): ReactNode => {
  const { t } = useTranslation();
  const { pathname } = useLocation();

  return (
    <AppShell>
      <Center width="page">
        <Stack gap={4}>
          <PageHeader
            description={t("notFound.description", { path: pathname })}
            title={t("notFound.title")}
          />
          <Text>
            <RouteLink to="/">{t("notFound.backHome")}</RouteLink>
          </Text>
        </Stack>
      </Center>
    </AppShell>
  );
};
