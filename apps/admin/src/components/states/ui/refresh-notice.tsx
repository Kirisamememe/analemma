import type { ReactNode } from "react";

import { HStack } from "@analemma/ui/layout";
import { Button } from "@analemma/ui/primitives/button";
import { Notice } from "@analemma/ui/primitives/notice";
import { Tooltip } from "@analemma/ui/primitives/overlays";
import { Text } from "@analemma/ui/typography";

import { useTranslate } from "@/i18n/use-translate";

const retryClassName =
  "-my-1.5 -me-1.5 shrink-0 text-warning is-focus-shown:focus-ring-inset"; // 知らせの高さを変えず、枠との隙間をそろえる

type Props = {
  /** 取得をやり直しているか。 */
  readonly isRetrying: boolean;
  /** 取得をやり直す関数。 */
  readonly onRetry: () => void;
  /** 知らせが消えたときに focus を引き継ぐ関数。 */
  readonly onRestoreFocus: () => void;
};

/** 最新のコンテンツを取得できず、前に取得したものを表示していることを伝え、やり直せる知らせ。 */
export const RefreshNotice = ({
  isRetrying,
  onRetry,
  onRestoreFocus,
}: Props): ReactNode => {
  const t = useTranslate();
  const retry = t("ui.errorState.retry");

  const retrying = {
    isPending: isRetrying,
    pendingLabel: t("ui.pending"),
    onPress: onRetry,
  };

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
    <Notice
      className="py-3"
      icon="cloud-alert"
      ref={restoreOnDismiss}
      tone="warning"
    >
      <HStack align="start" gap={2} justify="between" wrap={false}>
        <Text>{t("ui.refreshNotice.message")}</Text>
        <div className="contents @sm:hidden">
          <Tooltip label={retry}>
            <Button
              {...retrying}
              icon="rotate-cw"
              rounded="xs"
              size="sm"
              tone="quiet"
              aria-label={retry}
              className={retryClassName}
            />
          </Tooltip>
        </div>
        <div className="hidden @sm:contents">
          <Button
            {...retrying}
            icon="rotate-cw"
            rounded="xs"
            size="sm"
            tone="quiet"
            className={retryClassName}
          >
            {retry}
          </Button>
        </div>
      </HStack>
    </Notice>
  );
};
