import type { ReactNode } from "react";

import { HStack } from "@analemma/ui/layout";
import { Button } from "@analemma/ui/primitives/button";
import { Notice } from "@analemma/ui/primitives/notice";
import { Text } from "@analemma/ui/typography";

import { useTranslate } from "@/i18n/use-translate";

type Props = {
  /** 取得をやり直しているか。 */
  readonly isRetrying: boolean;
  /** 取得をやり直す関数。 */
  readonly onRetry: () => void;
  /** 知らせが消えたときに focus を引き継ぐ関数。 */
  readonly onRestoreFocus: () => void;
};

/** 最新の内容を取得できず、前に取得した内容を表示していることを伝え、やり直せる知らせ。 */
export const RefreshNotice = ({
  isRetrying,
  onRetry,
  onRestoreFocus,
}: Props): ReactNode => {
  const t = useTranslate();

  const restoreOnDismiss = (notice: HTMLDivElement | null) => {
    if (notice === null) return;

    return () => {
      if (!notice.contains(document.activeElement)) return;

      queueMicrotask(() => {
        if (document.activeElement === document.body) onRestoreFocus();
      });
    };
  };

  return (
    <Notice ref={restoreOnDismiss} tone="warning">
      <HStack align="center" gap={2} justify="between">
        <Text>{t("ui.refreshNotice.message")}</Text>
        <Button
          pendingLabel={t("ui.pending")}
          isPending={isRetrying}
          onPress={onRetry}
        >
          {t("ui.errorState.retry")}
        </Button>
      </HStack>
    </Notice>
  );
};
