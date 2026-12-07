import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { ConstrainedBox } from "@analemma/ui/layout";

import { PageHeader } from "@/components/page-header/ui/page-header";

/** ログインした後に最初に開く画面。 */
export const HomePage = (): ReactNode => {
  const { t } = useTranslation();

  return (
    <ConstrainedBox width="page">
      <PageHeader title={t("home.title")} />
    </ConstrainedBox>
  );
};
