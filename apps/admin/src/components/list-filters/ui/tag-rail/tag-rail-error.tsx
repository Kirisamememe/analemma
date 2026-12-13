import type { ReactNode } from "react";

import { HStack } from "@analemma/ui/layout";
import { Button } from "@analemma/ui/primitives/button";
import { Icon } from "@analemma/ui/primitives/graphics";
import { Tooltip } from "@analemma/ui/primitives/overlays";
import { Text } from "@analemma/ui/typography";

import { useFailedRetries } from "@/components/states/hooks/use-failed-retries";
import { useTranslate } from "@/i18n/use-translate";

/** タグの列を読み込めなかった知らせに渡す値。 */
type Props = {
  /** 何を読み込めなかったかを伝える文。 */
  title: string;
  /** 取り直しているか。 */
  isRetrying: boolean;
  /** 取り直す関数。 */
  onRetry: () => void;
};

/** タグの列の場所で、読み込めなかったことを伝え、取り直せる一行。 */
export const TagRailError = ({
  title,
  isRetrying,
  onRetry,
}: Props): ReactNode => {
  const t = useTranslate();
  const failedRetries = useFailedRetries(isRetrying);
  const retry = t("ui.errorState.retry");

  return (
    <HStack className="-mx-1 min-h-10 p-1" gap={2} wrap={false}>
      <HStack
        as="span"
        className="h-control-sm rounded-full bg-danger/10 px-3 text-danger"
        gap={1.5}
        inline
        wrap={false}
      >
        <Icon name="cloud-alert" size="sm" />
        <Text
          as="span"
          key={failedRetries}
          role="alert"
          truncate
          variant="label"
        >
          {failedRetries === 0 ? title : t("listFilter.failedAgain")}
        </Text>
      </HStack>
      <Tooltip label={retry}>
        <Button
          aria-label={retry}
          icon="rotate-cw"
          isPending={isRetrying}
          pendingLabel={t("ui.pending")}
          rounded="full"
          size="sm"
          onPress={onRetry}
        />
      </Tooltip>
    </HStack>
  );
};
