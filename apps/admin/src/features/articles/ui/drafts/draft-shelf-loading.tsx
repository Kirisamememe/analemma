import type { ReactNode } from "react";

import { Grid, VStack } from "@analemma/ui/layout";
import { Skeleton } from "@analemma/ui/primitives/graphics";

import { LoadingState } from "@/components/states/ui/loading-state";

const CARDS = ["first", "second"] as const;

/** 下書きの棚の骨組みに渡す値。 */
type Props = {
  /** 読み込んでいることを伝える文言。 */
  label: string;
};

/** 下書きが届くまで、棚の場所を空けて、見出しとカードの形をなぞる骨組み。 */
export const DraftShelfLoading = ({ label }: Props): ReactNode => (
  <LoadingState label={label} layout="custom">
    <VStack gap={3}>
      <Skeleton className="h-6" shape="text" width="sm" />
      <Grid className="@sm:grid-cols-2" gap={3}>
        {CARDS.map((card) => (
          <VStack
            className={[
              "rounded-control bg-surface shadow-control edge-outer",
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
  </LoadingState>
);
