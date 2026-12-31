import type { ReactNode } from "react";

import { HStack, VStack } from "@analemma/ui/layout";
import { Skeleton } from "@analemma/ui/primitives/graphics";

const CHIPS = [
  { key: "all", width: "sm" },
  { key: "untagged", width: "sm" },
  { key: "a", width: "xs" },
  { key: "b", width: "sm" },
  { key: "c", width: "sm" },
  { key: "d", width: "xs" },
] as const;

/** 絞り込みバーの中身が揃うまで、タグの列と条件の行の形に合わせて出す skeleton。 */
export const FilterBandSkeleton = (): ReactNode => (
  <VStack className="loading-state-animation" gap={2}>
    <HStack className="h-10 overflow-hidden py-1 @sm:gap-2" gap={1}>
      {CHIPS.map(({ key, width }) => (
        <Skeleton key={key} shape="chip" width={width} />
      ))}
    </HStack>
    <HStack className="h-8" gap={2} justify="between" wrap={false}>
      <Skeleton shape="text" width="md" />
      <Skeleton
        className="me-2 w-4 @sm:me-0 @sm:w-auto"
        shape="text"
        width="sm"
      />
    </HStack>
  </VStack>
);
