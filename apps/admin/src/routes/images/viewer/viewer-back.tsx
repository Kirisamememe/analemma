import type { ReactNode, RefObject } from "react";
import { useTranslation } from "react-i18next";

import { BackRouteLink } from "@/routes/navigation/back-route-link";

/** 一覧へ戻るリンクを受け取る部品に渡す値。 */
type Props = {
  /** 一覧へ戻るリンク。 */
  back?: RefObject<HTMLAnchorElement | null>;
};

/** 画像一覧へ戻るリンク。 */
export const ViewerBack = ({ back }: Props): ReactNode => {
  const { t } = useTranslation();

  return (
    <BackRouteLink ref={back} to="/images" search>
      {t("imageDetail.backToList")}
    </BackRouteLink>
  );
};
