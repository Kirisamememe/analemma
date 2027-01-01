import { Outlet, useRouterState } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { AppNavigation } from "./app-navigation";

import { AppShell } from "@/components/shell/ui/app-shell";

/** ログインした後の画面をナビと一緒に置くレイアウト。 */
export const SignedInLayout = (): ReactNode => {
  const pathname = useRouterState({
    select: (state) => state.matches.at(-1)?.pathname, // 移り終えた画面のパス(URL は、移り始めたときに替わる)
  });

  const fillsScreen = useRouterState({
    select: (state) => state.matches.at(-1)?.staticData.fillsScreen === true,
  });

  const hasPageBar = useRouterState({
    select: (state) => state.matches.at(-1)?.staticData.hasPageBar === true,
  });

  return (
    <AppShell
      nav={<AppNavigation />}
      pageKey={pathname}
      fill={fillsScreen}
      flush={hasPageBar}
    >
      <Outlet />
    </AppShell>
  );
};
