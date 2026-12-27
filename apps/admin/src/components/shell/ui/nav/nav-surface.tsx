import type { ReactNode } from "react";

import { Grid, VStack } from "@analemma/ui/layout";
import { type ClassName, merge } from "@analemma/ui/merge";

/** ナビの面に渡す値。 */
type Props = {
  /** 面に足す class。 */
  className?: ClassName | undefined;
  /** 中身に足す class。 */
  contentClassName?: ClassName | undefined;
  /** 面に載せる中身。 */
  children: ReactNode;
};

/** 画面の配色に合わせた暗い面に、中身を dark の配色で載せる、ナビの面。 */
export const NavSurface = ({
  className,
  contentClassName,
  children,
}: Props): ReactNode => (
  <Grid className={merge("bg-surface-strong", className)}>
    <VStack
      className={merge("scheme-dark edge-outer", contentClassName)}
      gap={0}
    >
      {children}
    </VStack>
  </Grid>
);
