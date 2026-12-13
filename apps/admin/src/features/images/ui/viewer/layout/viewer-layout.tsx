import type { ReactNode } from "react";

import { VStack } from "@analemma/ui/layout";
import { type ClassName, merge } from "@analemma/ui/merge";

/** 画像ビューアの 2 ペイン枠に渡す値。 */
type Props = {
  /** 読み上げから隠すか。 */
  "aria-hidden"?: boolean | undefined;
  /** 外側の箱に足す class。 */
  className?: ClassName | undefined;
  /** 並べる stage と panel。 */
  children: ReactNode;
};

/** 画像と情報を並べ、狭い画面では情報を画像の下に置く 2 ペインの枠。 */
export const ViewerLayout = ({
  "aria-hidden": ariaHidden,
  className,
  children,
}: Props): ReactNode => (
  <VStack
    aria-hidden={ariaHidden}
    className={merge("grow sm:min-h-0 sm:flex-row", className)}
    gap={0}
  >
    {children}
  </VStack>
);
