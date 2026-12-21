import { type ReactNode, useRef } from "react";

import { HStack, VStack } from "@analemma/ui/layout";
import { Button } from "@analemma/ui/primitives/button";
import { Heading } from "@analemma/ui/typography";

import { useKinds } from "./hooks/use-kinds";
import { KindRefreshNotice } from "./kind-refresh-notice";
import { KINDS_QUERY_KEY } from "./queries/kinds-query";

import { useRefreshFailure } from "@/api/server-state/use-refresh-failure";
import { useBlockingStatus } from "@/components/blocking-status";
import { QueryContent } from "@/components/query-content";
import { EmptyState } from "@/components/states/ui/empty-state";
import { useTranslate } from "@/i18n/use-translate";

const QUERY_KEYS = [KINDS_QUERY_KEY];

/** 種類を選ぶ欄に渡す値。 */
type Props = {
  /** 種類を選んだときに呼ぶ関数。 */
  onSelect: (name: string) => void;
};

/** 作るページモジュールの種類を選ぶ欄。 */
export const KindPicker = ({ onSelect }: Props): ReactNode => {
  const t = useTranslate();
  const blockingStatus = useBlockingStatus();
  const query = useKinds();
  const firstKind = useRef<HTMLButtonElement>(null);
  const buttonRef = (index: number) => (index === 0 ? firstKind : undefined);

  const restoreFocus = (): void => {
    if (firstKind.current === null) blockingStatus.focusTarget();
    else firstKind.current.focus();
  };

  const refreshFailure = useRefreshFailure(QUERY_KEYS);

  return (
    <VStack gap={3}>
      {refreshFailure !== undefined && (
        <KindRefreshNotice
          refreshFailure={refreshFailure}
          onRestoreFocus={restoreFocus}
        />
      )}
      <QueryContent
        failedTitle={t("pageModuleEditor.kindsLoadFailed")}
        level={2}
        loading="list"
        query={query}
      >
        {({ kinds }) =>
          kinds.length === 0 ? (
            <EmptyState
              icon="file-text"
              title={t("pageModuleEditor.emptyKinds")}
            />
          ) : (
            <VStack gap={3}>
              <Heading level={2}>{t("pageModuleEditor.chooseKind")}</Heading>
              <HStack gap={2}>
                {kinds.map((kind, index) => (
                  <Button
                    key={kind.name}
                    ref={buttonRef(index)}
                    onPress={() => {
                      onSelect(kind.name);
                    }}
                  >
                    {kind.label}
                  </Button>
                ))}
              </HStack>
            </VStack>
          )
        }
      </QueryContent>
    </VStack>
  );
};
