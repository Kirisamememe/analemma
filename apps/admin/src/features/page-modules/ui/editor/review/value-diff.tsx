import type { ReactNode } from "react";

import { InsetFrame } from "@analemma/ui/layout";
import { DiffRow } from "@analemma/ui/patterns/diff";

/** 前後の値の違いを見せる部品に渡す値。 */
type Props = {
  /** 前の値。 */
  before: string;
  /** 後の値。 */
  after: string;
};

/** 前後の値を、文字ごとには比べずに2行で見せる。 */
export const ValueDiff = ({ before, after }: Props): ReactNode => (
  <InsetFrame>
    <DiffRow kind="removed">{before}</DiffRow>
    <DiffRow kind="added">{after}</DiffRow>
  </InsetFrame>
);
