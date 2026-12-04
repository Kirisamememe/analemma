import type { ReactNode } from "react";

import { Cluster, Heading, Stack } from "@analemma/ui/layout";
import { EmptyState } from "@analemma/ui/patterns";
import { Button } from "@analemma/ui/primitives/button";

import { useKinds } from "./hooks/use-kinds";
import { KindRefreshNotice } from "./kind-refresh-notice";

import { QueryContent } from "@/components/query-content";
import { useTranslate } from "@/i18n/use-translate";

/** 種類を選ぶ欄に渡す値。 */
type KindPickerProps = {
  /** 種類を選んだときに呼ぶ関数。 */
  onSelect: (name: string) => void;
};

/** 作るページモジュールの種類を選ぶ欄。 */
export const KindPicker = ({ onSelect }: KindPickerProps): ReactNode => {
  const t = useTranslate();
  const query = useKinds();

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
                      onSelect(kind.name);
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
