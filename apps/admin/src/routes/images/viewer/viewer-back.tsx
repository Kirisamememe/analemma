import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { BackRouteLink } from "@/routes/navigation/back-route-link";

/** 画像一覧へ戻るリンク。 */
export const ViewerBack = (): ReactNode => {
  const { t } = useTranslation();

  return (
    <BackRouteLink to="/images" search>
      {t("imageDetail.backToList")}
    </BackRouteLink>
  );
};
