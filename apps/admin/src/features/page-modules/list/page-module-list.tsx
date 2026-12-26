import { type ReactNode, useState } from "react";

import { VStack } from "@analemma/ui/layout";

import { groupPageModules } from "./logic/group-page-modules";
import { PageModuleItem } from "./page-module-item";

import type { PageModuleSummary } from "@/features/page-modules/queries/page-modules-query";
import { KindSection } from "@/features/page-modules/ui/list/kind-section";
import { PageModuleGrid } from "@/features/page-modules/ui/list/page-module-grid";

/** ページモジュールの一覧に渡す値。 */
type Props = {
  /** 並べるページモジュール(server が返す順)。 */
  pageModules: readonly PageModuleSummary[];
  /** 種類の名前から引くラベル。 */
  kindLabels: ReadonlyMap<string, string>;
  /** 編集の画面の行き先を作る関数。 */
  hrefOf: (id: string) => string;
  /** 種類を選んだ作成の画面を開く関数。 */
  onAddToKind: (kind: string) => void;
};

/** 1件しか無い種類をまとめて先に出し、2件以上ある種類を見出しで分ける一覧。 */
export const PageModuleList = ({
  pageModules,
  kindLabels,
  hrefOf,
  onAddToKind,
}: Props): ReactNode => {
  const [now] = useState(() => new Date());
  const { singles, kinds } = groupPageModules(pageModules);
  const labelOf = (kind: string): string => kindLabels.get(kind) ?? kind;

  const renderItem = (
    pageModule: PageModuleSummary,
    detail: string,
  ): ReactNode => (
    <PageModuleItem
      key={pageModule.id}
      detail={detail}
      href={hrefOf(pageModule.id)}
      now={now}
      pageModule={pageModule}
    />
  );

  return (
    <VStack gap={8}>
      {singles.length > 0 && (
        <PageModuleGrid>
          {singles.map((pageModule) =>
            renderItem(pageModule, labelOf(pageModule.kind)),
          )}
        </PageModuleGrid>
      )}
      {kinds.map((group) => (
        <KindSection
          key={group.kind}
          kindLabel={labelOf(group.kind)}
          onAdd={() => {
            onAddToKind(group.kind);
          }}
        >
          {group.pageModules.map((pageModule) =>
            renderItem(pageModule, pageModule.slug),
          )}
        </KindSection>
      ))}
    </VStack>
  );
};
