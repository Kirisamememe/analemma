import type { ReactNode } from "react";

import { HStack, VStack } from "@analemma/ui/layout";
import { Skeleton } from "@analemma/ui/primitives/graphics";

import { CollectionCard } from "./collection-card";

import { LoadingState } from "@/components/states/ui/loading-state";
import { useTranslate } from "@/i18n/use-translate";

const ROWS = [0, 1, 2] as const;

/** 記事の一覧の形をなぞる、読み込み中の欄。 */
export const CollectionSkeleton = (): ReactNode => {
  const t = useTranslate();

  return (
    <LoadingState label={t("ui.loading")} layout="custom">
      <CollectionCard heading={<Skeleton shape="text" width="sm" />}>
        <VStack className="py-1" gap={0}>
          {ROWS.map((row) => (
            <HStack className="h-12.5 px-3" gap={3} key={row} wrap={false}>
              <span className="relative h-10.5 w-14 shrink-0 overflow-hidden rounded-xs">
                <Skeleton shape="media" width="full" />
              </span>
              <Skeleton shape="text" width="md" />
            </HStack>
          ))}
          <HStack className="px-3 pb-1.5" gap={3} wrap={false}>
            <span className="w-14 shrink-0" />
            <Skeleton shape="caption" width="xs" />
          </HStack>
        </VStack>
      </CollectionCard>
    </LoadingState>
  );
};
