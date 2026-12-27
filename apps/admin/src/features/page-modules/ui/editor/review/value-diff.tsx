import type { ReactNode } from "react";

import { DiffBox } from "@/components/diff/ui/diff-box";
import { DiffRow } from "@/components/diff/ui/diff-row";

/** 前後の値の違いに渡す値。 */
type Props = {
  /** 前の値。 */
  before: string;
  /** 後の値。 */
  after: string;
};

/** 前後の値を、文字ごとには比べずに2行で見せる。 */
export const ValueDiff = ({ before, after }: Props): ReactNode => (
  <DiffBox>
    <DiffRow kind="removed">{before}</DiffRow>
    <DiffRow kind="added">{after}</DiffRow>
  </DiffBox>
);
