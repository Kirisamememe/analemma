import { useRouter } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

import type { ToastController } from "@analemma/ui/primitives/overlays";
import { UiProvider } from "@analemma/ui/primitives/ui-provider";

import { toRegionalLocale } from "@/i18n/locales";

/** 部品につなぐ Provider に渡す値。 */
type Props = {
  /** 外部から共有する Toast の操作窓口。 */
  toastController?: ToastController | undefined;
  /** 管理画面の中身。 */
  children: ReactNode;
};

/** 部品に、i18next の今の言語と訳と、TanStack Router での移動をつなぐ Provider。 */
export const ConnectedUiProvider = ({
  toastController,
  children,
}: Props): ReactNode => {
  const router = useRouter();
  const { i18n, t } = useTranslation();

  return (
    <UiProvider
      locale={toRegionalLocale(i18n.language)}
      navigate={(href) => {
        void router.navigate({ href });
      }}
      toastCloseLabel={t("ui.close")}
      toastController={toastController}
    >
      {children}
    </UiProvider>
  );
};
