import type { ReactNode } from "react";

import { Grid, VStack } from "@analemma/ui/layout";
import { merge } from "@analemma/ui/merge";

import { ContentContainer } from "./content-container";
import { PageTransition } from "./page-transition";

/** 画面の骨組みに渡す値。 */
type Props = {
  /** 画面のナビ。 */
  nav?: ReactNode;
  /** 画面を見分ける値。 */
  pageKey?: string | undefined;
  /** 中身を画面の高さに収め、余白を持たせないか(中身が自分でスクロールする編集の画面)。 */
  fill?: boolean;
  /** 画面の中身。 */
  children: ReactNode;
};

/** 画面の地と、ナビと本文の並べ方と、中身の上下の余白と、中身が出る動きを持つ骨組み。 */
export const AppShell = ({
  nav,
  pageKey,
  fill = false,
  children,
}: Props): ReactNode => {
  const content = (
    <PageTransition pageKey={pageKey} fill={fill}>
      {children}
    </PageTransition>
  );

  if (nav === undefined || nav === null || nav === false) {
    return (
      <div
        className={merge("min-h-dvh bg-canvas text-fg", fill && "grid h-dvh")}
      >
        <div className="contents">
          <ContentContainer
            as="main"
            className={merge(
              "relative",
              fill ? "min-h-0 overflow-clip" : "py-8",
            )}
          >
            {content}
          </ContentContainer>
        </div>
      </div>
    );
  }

  return (
    <VStack
      className={merge(
        "min-h-dvh bg-surface-sunken text-fg sm:flex-row",
        fill && "h-dvh",
      )}
      gap={0}
    >
      {nav}
      <Grid className={merge("grow sm:p-2 sm:pl-0", fill && "min-h-0")}>
        <ContentContainer
          as="main"
          className={merge(
            "relative grow bg-surface",
            "sm:rounded-surface sm:shadow-control sm:edge-outer",
            fill ? "min-h-0 overflow-clip" : "px-2 py-8 sm:px-4",
          )}
        >
          {content}
        </ContentContainer>
      </Grid>
    </VStack>
  );
};
