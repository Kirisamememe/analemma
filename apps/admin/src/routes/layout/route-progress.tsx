import { useRouterState } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { NavigationProgress } from "@analemma/ui/primitives/navigation";

import { useIsLoadingFirstData } from "@/api/server-state/pending-state";

/** 画面を移る間と、最初のデータを読み込む間、画面の上端にプログレスバーを表示する。 */
export const RouteProgress = (): ReactNode => {
  const isRouting = useRouterState({ select: (state) => state.isLoading });
  const isLoadingData = useIsLoadingFirstData();
  const { t } = useTranslation();

  return (
    <NavigationProgress
      isActive={isRouting || isLoadingData}
      label={t("ui.loading")}
    />
  );
};
