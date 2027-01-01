import type { ReactNode } from "react";

import { InsetFrame } from "@analemma/ui/layout";
import { DiffCell } from "@analemma/ui/patterns/diff";

/** 前後の画像の違いを見せる部品に渡す値。 */
type Props = {
  /** 前の画像。 */
  before: ReactNode;
  /** 後の画像。 */
  after: ReactNode;
};

/** 前後の画像を、左右に並べて見せる。 */
export const ImageDiff = ({ before, after }: Props): ReactNode => (
  <InsetFrame>
    <div className="grid grid-cols-2">
      <DiffCell kind="removed">{before}</DiffCell>
      <DiffCell kind="added">{after}</DiffCell>
    </div>
  </InsetFrame>
);
