import type { ReactNode } from "react";

import { Grid } from "@analemma/ui/layout";

type Props = {
  /** カードの一覧か、読み込み中の skeleton を並べる要素か。 */
  as?: "div" | "ul";
  /** 並べるカード。 */
  children: ReactNode;
};

/** ページモジュールのカードを、幅に合わせて1〜3列に並べる。 */
export const PageModuleGrid = ({ as = "ul", children }: Props): ReactNode => (
  <Grid as={as} className="@sm:grid-cols-2 @md:grid-cols-3" gap={3}>
    {children}
  </Grid>
);
