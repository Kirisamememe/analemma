import { type ReactNode, useRef } from "react";
import { useTranslation } from "react-i18next";

import { VStack } from "@analemma/ui/layout";
import { Text } from "@analemma/ui/typography";

import { useBlockingStatus } from "@/components/blocking-status";
import { PageContainer } from "@/components/shell/ui/page-container";
import { RouteLink } from "@/routes/navigation/route-link";

/** 作成と編集の画面の枠に渡す値。 */
type Props = {
  /** 一覧へ戻るリンクの下に置く、見出しと中身。 */
  children: ReactNode;
};

/** 一覧へ戻るリンクと、その下の見出しと中身を置く、作成と編集の画面の枠。 */
export const EditorFrame = ({ children }: Props): ReactNode => {
  const { t } = useTranslation();
  const blockingStatus = useBlockingStatus();
  const unregister = useRef<(() => void) | undefined>(undefined);

  const bindBackLink = (link: HTMLAnchorElement | null): void => {
    unregister.current?.();
    unregister.current =
      link === null
        ? undefined
        : blockingStatus.registerFocusTarget(() => {
            link.focus();

            return document.activeElement === link;
          });
  };

  return (
    <PageContainer width="form">
      <VStack gap={3}>
        <Text variant="caption">
          <RouteLink ref={bindBackLink} to="/page-modules" variant="back">
            {t("pageModuleEditor.backToList")}
          </RouteLink>
        </Text>
        {children}
      </VStack>
    </PageContainer>
  );
};
