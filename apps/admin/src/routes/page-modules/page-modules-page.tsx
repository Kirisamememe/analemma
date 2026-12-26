import { useNavigate, useRouter } from "@tanstack/react-router";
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

  const router = useRouter();

  const create = (kind?: string): void => {
    void navigate({
      to: "/page-modules/new",
      search: kind === undefined ? {} : { kind },
    });
  };

  return (
    <PageContainer width="page">
      <VStack gap={8}>
        <PageHeader
          description={t("pageModules.description")}
          title={t("pageModules.title")}
        />
        <PageModulesSection
          hrefOf={(id) =>
            router.buildLocation({ to: "/page-modules/$id", params: { id } })
              .href
          }
          onCreate={create}
        />
      </VStack>
    </PageContainer>
  );
};
