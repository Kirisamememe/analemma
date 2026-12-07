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
  /** 画面の中身。 */
  children: ReactNode;
};

/** 画面の地と、ナビと本文の並べ方と、中身の上下の余白と、中身が出る動きを持つ骨組み。 */
export const AppShell = ({ nav, pageKey, children }: Props): ReactNode => {
  const content = <PageTransition pageKey={pageKey}>{children}</PageTransition>;

  if (nav === undefined || nav === null || nav === false) {
    return (
      <div className="min-h-dvh bg-canvas text-fg">
        <div className="contents">
          <ContentContainer as="main" className="relative py-8">
            {content}
          </ContentContainer>
        </div>
      </div>
    );
  }

  return (
    <VStack className="min-h-dvh bg-surface-sunken text-fg sm:flex-row" gap={0}>
      {nav}
      <Grid className="grow sm:p-2 sm:pl-0">
        <ContentContainer
          as="main"
          className={merge(
            "relative grow bg-surface px-2 py-8",
            "sm:rounded-surface sm:px-4 sm:shadow-control sm:edge-outer",
          )}
        >
          {content}
        </ContentContainer>
      </Grid>
    </VStack>
  );
};
