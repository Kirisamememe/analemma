import type { ReactNode } from "react";

import { Button } from "@analemma/ui/primitives/button";
import { Text } from "@analemma/ui/typography";

import { CollectionActionLabel } from "./collection-action-label";
import { CollectionRow } from "./collection-row";

import type { QueryRetry } from "@/api/server-state/server-state";
import { useFailedRetries } from "@/components/states/hooks/use-failed-retries";
import { useTranslate } from "@/i18n/use-translate";

type Props = QueryRetry & {
  /** 何を読み込めなかったかを伝える文。 */
  title: string;
  /** 一覧の枠の中に置くか。 */
  isEmbedded?: boolean;
};

/** 読み込めなかったことを伝え、取り直せる1行。 */
export const CollectionFailureRow = ({
  title,
  isEmbedded = false,
  isRetrying,
  retry,
}: Props): ReactNode => {
  const t = useTranslate();
  const failedRetries = useFailedRetries(isRetrying);
  const label = t("ui.errorState.retry");

  return (
    <CollectionRow icon="cloud-alert" isDanger isEmbedded={isEmbedded}>
      <Text as="span" className="grow" key={failedRetries} role="alert">
        {failedRetries === 0 ? title : t("listFilter.failedAgain")}
      </Text>
      <Button
        aria-label={label}
        className="shrink-0"
        isPending={isRetrying}
        pendingLabel={t("ui.pending")}
        size="sm"
        onPress={retry}
      >
        <CollectionActionLabel icon="rotate-cw" label={label} />
      </Button>
    </CollectionRow>
  );
};
