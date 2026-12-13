import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { PageHeader } from "@/components/page-header/ui/page-header";
import { PageContainer } from "@/components/shell/ui/page-container";

/** ログインした後に最初に開く画面。 */
export const HomePage = (): ReactNode => {
  const { t } = useTranslation();

  return (
    <PageContainer width="page">
      <PageHeader title={t("home.title")} />
    </PageContainer>
  );
};
