import type { ReactNode } from "react";

import { Grid, VStack } from "@analemma/ui/layout";
import { Skeleton } from "@analemma/ui/primitives/graphics";

const CARDS = ["first", "second"] as const;

/** 下書きが届くまで、下書きの一覧の場所を空けて、見出しとカードの形で出す skeleton。 */
export const DraftShelfLoading = (): ReactNode => (
  <VStack className="loading-state-animation" gap={3}>
    <Skeleton className="h-6" shape="text" width="sm" />
    <Grid className="@sm:grid-cols-2" gap={3}>
      {CARDS.map((card) => (
        <VStack
          className={[
            "rounded-control border bg-surface shadow-control",
            "ps-4 pe-3 pt-3 pb-4 @sm:min-h-44",
          ]}
          gap={2}
          key={card}
        >
          <Skeleton className="h-control-sm" shape="caption" width="sm" />
          <Skeleton shape="text" width="lg" />
          <Skeleton shape="text" width="full" />
        </VStack>
      ))}
    </Grid>
  </VStack>
);
