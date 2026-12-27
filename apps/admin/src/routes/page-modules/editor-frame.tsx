import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { PageWithBar } from "@/components/shell/ui/page-bar/page-with-bar";
import { BarBackRouteLink } from "@/routes/navigation/bar-back-route-link";

/** 作成と編集の画面の枠に渡す値。 */
type Props = {
  /** 中身の幅(情報の欄を添えたフォームか、カードの一覧か)。 */
  width?: "form-with-panel" | "page";
  /** 戻り先(ページモジュールの一覧か、種類を選ぶ画面か)。 */
  backTo?: "list" | "kinds";
  /** 帯の下に置く、見出しと中身。 */
  children: ReactNode;
};

/** 前の画面へ戻るリンクのある帯の下に、見出しと中身を置く、作成と編集の画面の枠。 */
export const EditorFrame = ({
  width = "form-with-panel",
  backTo = "list",
  children,
}: Props): ReactNode => {
  const { t } = useTranslation();

  const back =
    backTo === "list" ? (
      <BarBackRouteLink to="/page-modules">
        {t("pageModuleEditor.backToList")}
      </BarBackRouteLink>
    ) : (
      <BarBackRouteLink search={{}} to="/page-modules/new">
        {t("pageModuleEditor.backToKinds")}
      </BarBackRouteLink>
    );

  return (
    <PageWithBar back={back} width={width}>
      {children}
    </PageWithBar>
  );
};
