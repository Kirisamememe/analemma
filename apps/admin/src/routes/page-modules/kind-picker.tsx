import { useNavigate } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { Cluster, Heading, Stack } from "@analemma/ui/layout";
import { EmptyState } from "@analemma/ui/patterns";
import { Button } from "@analemma/ui/primitives/button";

import { useAppContext } from "@/api/app-context";
import { useApiQuery } from "@/api/server-state/server-state";
import { QueryContent } from "@/components/query-content";
import { KindRefreshNotice } from "@/features/page-modules/list/kind-refresh-notice";
import {
  KIND_STALE_TIME,
  KINDS_QUERY_KEY,
  loadKinds,
} from "@/features/page-modules/queries/page-modules-query";

/** 種類を選ぶ欄に渡す値。 */
type KindPickerProps = {
  /** 種類を選んだときに呼ぶ関数。 */
  onPick: () => void;
};

/** 作るページモジュールの種類を選ぶ欄。 */
export const KindPicker = ({ onPick }: KindPickerProps): ReactNode => {
  const { api } = useAppContext();
  const { t } = useTranslation();
  const navigate = useNavigate();

  const query = useApiQuery({
    key: KINDS_QUERY_KEY,
    staleTime: KIND_STALE_TIME,
    onRefreshError: "keepWithRetry",
    load: () => loadKinds(api),
  });

  const refreshFailure =
    query._tag === "Loaded" ? query.refreshFailure : undefined;

  return (
    <Stack gap={3}>
      {refreshFailure !== undefined && (
        <KindRefreshNotice source="list" refreshFailure={refreshFailure} />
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
            <Stack gap={3}>
              <Heading level={2}>{t("pageModuleEditor.chooseKind")}</Heading>
              <Cluster gap={2}>
                {kinds.map((kind) => (
                  <Button
                    key={kind.name}
                    onPress={() => {
                      onPick();
                      void navigate({
                        to: "/page-modules/new",
                        search: { kind: kind.name },
                      });
                    }}
                  >
                    {kind.label}
                  </Button>
                ))}
              </Cluster>
            </Stack>
          )
        }
      </QueryContent>
    </Stack>
  );
};
