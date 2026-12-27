import type { ReactNode } from "react";

import { DiffBox } from "@/components/text-diff/ui/diff-box";
import { DiffCell } from "@/components/text-diff/ui/diff-cell";

/** 前後の画像の違いに渡す値。 */
type Props = {
  /** 前の画像。 */
  before: ReactNode;
  /** 後の画像。 */
  after: ReactNode;
};

/** 前後の画像を、左右に並べて見せる。 */
export const ImageDiff = ({ before, after }: Props): ReactNode => (
  <DiffBox>
    <div className="grid grid-cols-2">
      <DiffCell kind="removed">{before}</DiffCell>
      <DiffCell kind="added">{after}</DiffCell>
    </div>
  </DiffBox>
);
