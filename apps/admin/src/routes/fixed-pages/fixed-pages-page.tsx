import { useNavigate } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { Center, Stack } from "@analemma/ui/layout";
import { PageHeader } from "@analemma/ui/patterns";

import { FixedPagesSection } from "@/features/fixed-pages/list/fixed-pages-section";

/** 固定ページを一覧し、並べ直す画面。 */
export const FixedPagesPage = (): ReactNode => {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const create = (): void => {
    void navigate({ to: "/fixed-pages/new" });
  };

  return (
    <Center width="form">
      <Stack gap={8}>
        <PageHeader
          description={t("fixedPages.description")}
          title={t("fixedPages.title")}
        />
        <FixedPagesSection
          onCreate={create}
          onEdit={(id) => {
            void navigate({ to: "/fixed-pages/$id", params: { id } });
          }}
        />
      </Stack>
    </Center>
  );
};
