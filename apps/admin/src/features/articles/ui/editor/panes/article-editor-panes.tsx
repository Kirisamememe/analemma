import type { ReactNode } from "react";

import { Grid } from "@analemma/ui/layout";

/** 2つのエディタを置く場所に渡す値。 */
type Props = {
  /** ソースエディタと WYSIWYG エディタのペインと、その上に浮かべるもの。 */
  children: ReactNode;
};

/** ソースエディタと WYSIWYG エディタを置く場所。 */
export const ArticleEditorPanes = ({ children }: Props): ReactNode => (
  <Grid
    className={[
      "relative min-h-0 flex-1 auto-cols-fr grid-flow-col grid-rows-1",
      "article-editor-colors",
    ]}
  >
    {children}
  </Grid>
);
