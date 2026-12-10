import { Outlet, useRouteContext } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { RouteProgress } from "./route-progress";

import { ConnectedUiProvider } from "@/app/connected-ui-provider";

/** すべての画面に UI の Provider を渡し、読み込みの間は上端に帯を流す。 */
export const RootLayout = (): ReactNode => {
  const { toast } = useRouteContext({ from: "__root__" });

  return (
    <ConnectedUiProvider toastController={toast}>
      <RouteProgress />
      <Outlet />
    </ConnectedUiProvider>
  );
};
