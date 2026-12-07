import type { ReactNode, Ref } from "react";

import { VStack } from "@analemma/ui/layout";
import { type ClassName, merge } from "@analemma/ui/merge";

/** 画像ビューアの情報パネルに渡す値。 */
type Props = {
  /** 情報パネルのアクセシブルな名前。 */
  "aria-label"?: string | undefined;
  /** 情報パネルに足す class。 */
  className?: ClassName | undefined;
  /** 情報パネルの要素参照。 */
  ref?: Ref<HTMLElement> | undefined;
  /** 情報パネルの tabIndex。 */
  tabIndex?: number | undefined;
  /** 情報パネルの中身。 */
  children: ReactNode;
};

/** 画像ビューアの情報パネル。 */
export const ViewerPanel = ({
  "aria-label": ariaLabel,
  className,
  ref,
  tabIndex,
  children,
}: Props): ReactNode => (
  <VStack
    aria-label={ariaLabel}
    as="aside"
    className={merge(
      "separator-t bg-surface p-6",
      "md:w-88 md:shrink-0 md:overflow-y-auto md:separator-s",
      className,
    )}
    gap={6}
    ref={ref}
    tabIndex={tabIndex}
  >
    {children}
  </VStack>
);
