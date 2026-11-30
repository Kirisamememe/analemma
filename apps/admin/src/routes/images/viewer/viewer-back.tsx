import type { ReactNode, RefObject } from "react";
import { useTranslation } from "react-i18next";

import { Text } from "@analemma/ui/layout";

import { RouteLink } from "@/routes/navigation/route-link";

/** 一覧へ戻るリンクを受け取る部品に渡す値。 */
type BackProps = {
  /** 一覧へ戻るリンク。 */
  back?: RefObject<HTMLAnchorElement | null>;
};

/** 画像一覧へ戻るリンク。 */
export const ViewerBack = ({ back }: BackProps): ReactNode => {
  const { t } = useTranslation();

  return (
    <Text variant="caption">
      <RouteLink ref={back} to="/images" search variant="back">
        {t("imageDetail.backToList")}
      </RouteLink>
    </Text>
  );
};
