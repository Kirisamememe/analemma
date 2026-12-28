import type { ReactNode } from "react";

import { VStack } from "@analemma/ui/layout";
import { Separator } from "@analemma/ui/primitives/separator";

import {
  PAGE_MODULES_QUERY_KEY,
  loadPageModules,
} from "../queries/page-modules-query";
import { KindGuide } from "../ui/kind-guide";
import { KindCard } from "../ui/kinds/kind-card";
import { KindColumns } from "../ui/kinds/kind-columns";
import { KindGroup } from "../ui/kinds/kind-group";
import { useKinds } from "./hooks/use-kinds";
import { countByKind, splitKinds } from "./logic/kind-sections";
import { KINDS_QUERY_KEY } from "./queries/kinds-query";

import type { ApiOutputs } from "@/api/api-types";
import { useAppContext } from "@/api/app-context";
import { useApiQuery } from "@/api/server-state/server-state";
import { QueryContent } from "@/components/query-content";
import { RefreshFailureNotice } from "@/components/states/refresh-failure-notice";
import { EmptyState } from "@/components/states/ui/empty-state";
import { useTranslate } from "@/i18n/use-translate";

type Kind = ApiOutputs["admin"]["kinds"]["list"]["kinds"][number];

const QUERY_KEYS = [KINDS_QUERY_KEY, PAGE_MODULES_QUERY_KEY];

/** 種類を選ぶ欄に渡す値。 */
type Props = {
  /** 種類を選んだときに呼ぶ関数。 */
  onSelect: (name: string) => void;
};

/** 作るページモジュールの種類を、プリセットとカスタムに分けて選ぶ欄。 */
export const KindPicker = ({ onSelect }: Props): ReactNode => {
  const t = useTranslate();
  const { api } = useAppContext();
  const query = useKinds();

  const pageModules = useApiQuery({
    key: PAGE_MODULES_QUERY_KEY,
    load: () => loadPageModules(api),
  });

  const counts = countByKind(
    pageModules._tag === "Loaded" ? pageModules.data.pageModules : [],
  );

  const columnsOf = (kinds: readonly Kind[]): ReactNode => (
    <KindColumns
      cards={kinds.map(({ name, label, fields }) => ({
        name,
        card: (
          <KindCard
            createdCount={counts.get(name)}
            fields={fields}
            label={label}
            onSelect={() => {
              onSelect(name);
            }}
          />
        ),
      }))}
    />
  );

  const customGroup = (content: ReactNode): ReactNode => (
    <KindGroup title={t("pageModuleEditor.customKinds")}>{content}</KindGroup>
  );

  const noCustoms = (
    <EmptyState
      icon="file-text"
      title={t("pageModuleEditor.emptyCustomKinds")}
    />
  );

  return (
    <VStack gap={4}>
      {query._tag === "Loaded" && <RefreshFailureNotice keys={QUERY_KEYS} />}
      <QueryContent
        failedTitle={t("pageModuleEditor.kindsLoadFailed")}
        level={2}
        loading="list"
        query={query}
      >
        {({ kinds }) => {
          const { presets, customs } = splitKinds(kinds);

          return (
            <VStack gap={12}>
              <KindGroup title={t("pageModuleEditor.presetKinds")}>
                {columnsOf(presets)}
              </KindGroup>
              {customs.length === 0 ? (
                <VStack gap={4}>
                  {customGroup(noCustoms)}
                  <KindGuide />
                </VStack>
              ) : (
                <VStack gap={6}>
                  {customGroup(columnsOf(customs))}
                  <Separator />
                  <KindGuide />
                </VStack>
              )}
            </VStack>
          );
        }}
      </QueryContent>
      {query._tag === "Failed" && <KindGuide />}
    </VStack>
  );
};
