import type { ReactNode, Ref } from "react";
import { useTranslation } from "react-i18next";

import { VStack } from "@analemma/ui/layout";

import { PageContainer } from "@/components/shell/ui/page-container";
import { BackRouteLink } from "@/routes/navigation/back-route-link";

/** 作成と編集の画面の枠に渡す値。 */
type Props = {
  /** 一覧へ戻るリンクの参照。 */
  backLinkRef?: Ref<HTMLAnchorElement> | undefined;
  /** 一覧へ戻るリンクの下に置く、見出しと中身。 */
  children: ReactNode;
};

/** 一覧へ戻るリンクと、その下の見出しと中身を置く、作成と編集の画面の枠。 */
export const EditorFrame = ({ backLinkRef, children }: Props): ReactNode => {
  const { t } = useTranslation();

  return (
    <PageContainer width="form">
      <VStack gap={3}>
        <BackRouteLink ref={backLinkRef} to="/page-modules">
          {t("pageModuleEditor.backToList")}
        </BackRouteLink>
        {children}
      </VStack>
    </PageContainer>
  );
};
