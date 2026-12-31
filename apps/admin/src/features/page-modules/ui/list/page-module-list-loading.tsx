import type { ReactNode } from "react";

import { VStack } from "@analemma/ui/layout";
import { Skeleton } from "@analemma/ui/primitives/graphics";

import { PageModuleCardFrame } from "./page-module-card-frame";
import { PageModuleGrid } from "./page-module-grid";

import { LoadingState } from "@/components/states/ui/loading-state";
import { useTranslate } from "@/i18n/use-translate";

const CARDS = ["first", "second", "third"] as const;

/** ページモジュールと種類が届くまで、カードの形に合わせて出す skeleton。 */
export const PageModuleListLoading = (): ReactNode => {
  const t = useTranslate();

  return (
    <LoadingState label={t("ui.loading")} layout="custom">
      <PageModuleGrid as="div">
        {CARDS.map((card) => (
          <PageModuleCardFrame as="div" key={card}>
            <VStack className="grow" gap={0.5}>
              <Skeleton shape="text" width="sm" />
              <Skeleton shape="caption" width="md" />
            </VStack>
          </PageModuleCardFrame>
        ))}
      </PageModuleGrid>
    </LoadingState>
  );
};
