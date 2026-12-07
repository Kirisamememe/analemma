import { useRouter } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { VStack } from "@analemma/ui/layout";
import { Button } from "@analemma/ui/primitives/button";
import { Notice } from "@analemma/ui/primitives/notice";

import { PageHeader } from "@/components/page-header/ui/page-header";
import { AppShell } from "@/components/shell/ui/app-shell";
import { PageContainer } from "@/components/shell/ui/page-container";

/** セッションを確かめられなかったときの画面。 */
export const SessionErrorPage = (): ReactNode => {
  const { t } = useTranslation();
  const router = useRouter();

  return (
    <AppShell>
      <PageContainer width="narrow">
        <VStack gap={6}>
          <PageHeader title={t("sessionError.title")} />
          <Notice tone="danger">{t("sessionError.description")}</Notice>
          <Button
            onPress={() => {
              void router.invalidate();
            }}
            tone="primary"
          >
            {t("sessionError.retry")}
          </Button>
        </VStack>
      </PageContainer>
    </AppShell>
  );
};
