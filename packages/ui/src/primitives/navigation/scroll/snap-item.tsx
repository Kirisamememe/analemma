import type { ReactNode, Ref } from "react";

import { type ClassName, merge } from "@analemma/ui/merge";

type SnapItemProps = {
  /** 左端に止める中身。 */
  children: ReactNode;
  /** 止める要素(大きさや位置を測るときに使う)。 */
  ref?: Ref<HTMLDivElement> | undefined;
  /** 外から足すクラス名。 */
  className?: ClassName | undefined;
};

/** `snap` を付けた ScrollView の中で、領域の左端に止まる1つ分。 */
export const SnapItem = ({
  children,
  ref,
  className,
}: SnapItemProps): ReactNode => (
  <div className={merge("relative flex-none snap-start", className)} ref={ref}>
    {children}
  </div>
);
