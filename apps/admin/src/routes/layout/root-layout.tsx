import { Outlet, useRouter } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { RouteProgress } from "./route-progress";

import { ConnectedUiProvider } from "@/app/connected-ui-provider";

/** すべての画面に UI の Provider を渡し、読み込みの間は画面の上端にプログレスバーを表示する。 */
export const RootLayout = (): ReactNode => {
  const { toastStore } = useRouter().options.context;

  return (
    <ConnectedUiProvider toastStore={toastStore}>
      <RouteProgress />
      <Outlet />
    </ConnectedUiProvider>
  );
};
