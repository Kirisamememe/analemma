import { Outlet, useRouterState } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { AppNavigation } from "./app-navigation";

import { BlockingStatusProvider } from "@/components/blocking-status";
import { AppShell } from "@/components/shell/ui/app-shell";

/** ログインした後の画面をナビと一緒に置く骨組み。 */
export const SignedInLayout = (): ReactNode => {
  const pathname = useRouterState({
    select: (state) => state.matches.at(-1)?.pathname, // 移り終えた画面のパス(URL は、移り始めたときに替わる)
  });

  const fillsScreen = useRouterState({
    select: (state) => state.matches.at(-1)?.staticData.fillsScreen === true,
  });

  const locationKey = useRouterState({
    select: ({ resolvedLocation }) => resolvedLocation?.href,
  });

  return (
    <BlockingStatusProvider locationKey={locationKey}>
      <AppShell nav={<AppNavigation />} pageKey={pathname} fill={fillsScreen}>
        <Outlet />
      </AppShell>
    </BlockingStatusProvider>
  );
};
