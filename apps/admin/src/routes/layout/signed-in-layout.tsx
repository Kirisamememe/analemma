import { Outlet, useRouterState } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { AppShell } from "@analemma/ui/layout";

import { AppNavigation } from "./app-navigation";

import { SaveStatusProvider } from "@/features/page-modules/editor/save-status-provider";

/** ログインした後の画面をナビと一緒に置く骨組み。 */
export const SignedInLayout = (): ReactNode => {
  const pathname = useRouterState({
    select: (state) => state.matches.at(-1)?.pathname, // 移り終えた画面のパス(URL は、移り始めたときに替わる)
  });

  const editorLocation = useRouterState({
    select: ({ resolvedLocation }) =>
      resolvedLocation?.pathname.startsWith("/page-modules/") === true
        ? resolvedLocation.href
        : undefined,
  });

  return (
    <SaveStatusProvider location={editorLocation}>
      <AppShell nav={<AppNavigation />} pageKey={pathname}>
        <Outlet />
      </AppShell>
    </SaveStatusProvider>
  );
};
