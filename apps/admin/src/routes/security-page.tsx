import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { VStack } from "@analemma/ui/layout";

import { PageHeader } from "@/components/page-header/ui/page-header";
import { PageContainer } from "@/components/shell/ui/page-container";
import { PasskeysSection } from "@/features/passkeys/passkeys-section";
import { LogOutAllSection } from "@/features/session";

/** パスキーとセッションを扱う画面。 */
export const SecurityPage = (): ReactNode => {
  const { t } = useTranslation();

  return (
    <PageContainer width="form">
      <VStack gap={8}>
        <PageHeader
          description={t("security.description")}
          title={t("security.title")}
        />
        <PasskeysSection />
        <LogOutAllSection />
      </VStack>
    </PageContainer>
  );
};
