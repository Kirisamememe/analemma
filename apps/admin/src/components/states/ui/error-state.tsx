import type { ReactNode, Ref } from "react";

import { VStack } from "@analemma/ui/layout";
import { Button } from "@analemma/ui/primitives/button";
import { Heading, Text } from "@analemma/ui/typography";

import { useFailedRetries } from "../hooks/use-failed-retries";

import { StatePanel } from "@/components/states/ui/state-panel";
import { useTranslate } from "@/i18n/use-translate";

const LAYOUTS = {
  inline: "outlined",
  screen: "screen",
  embedded: "embedded",
} as const;

/** 読み込めなかった欄に渡す値。 */
type Props = {
  /** 何を読み込めなかったかを伝える見出し。 */
  title: string;
  /** 次にすることの補足(既定は接続を確かめて試し直すこと)。 */
  description?: string | undefined;
  /** 見出しのレベル。 */
  level: 1 | 2 | 3;
  /** 置く場所(一覧の中か、画面の中身の全体か、親の枠の中か)。 */
  layout: "inline" | "screen" | "embedded";
  /** 取り直しているか。 */
  isRetrying: boolean;
  /** 取り直す関数。 */
  onRetry: () => void;
  /** 再試行のボタンに focus を移すための ref。 */
  retryRef?: Ref<HTMLButtonElement> | undefined;
};

/** 読み込めなかったことと次にすることを伝え、取り直せる欄。 */
export const ErrorState = ({
  title,
  description,
  level,
  layout,
  isRetrying,
  onRetry,
  retryRef,
}: Props): ReactNode => {
  const t = useTranslate();
  const failedRetries = useFailedRetries(isRetrying);

  return (
    <StatePanel
      actions={
        <Button
          pendingLabel={t("ui.pending")}
          isPending={isRetrying}
          onPress={onRetry}
          ref={retryRef ?? null}
        >
          {t("ui.errorState.retry")}
        </Button>
      }
      icon="cloud-alert"
      layout={LAYOUTS[layout]}
      tone="danger"
    >
      <VStack
        align="center"
        className="max-w-md text-balance"
        gap={1}
        key={failedRetries}
        role="alert"
      >
        <Heading level={level}>{title}</Heading>
        {failedRetries === 0 ? (
          <Text tone="muted">
            {description ?? t("ui.errorState.description")}
          </Text>
        ) : (
          <VStack gap={0}>
            <Text tone="muted">{t("ui.errorState.failedAgain")}</Text>
            <Text tone="muted">{t("ui.errorState.retryLater")}</Text>
          </VStack>
        )}
      </VStack>
    </StatePanel>
  );
};
