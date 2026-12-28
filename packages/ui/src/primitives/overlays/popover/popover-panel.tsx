import type { ReactNode } from "react";
import { Popover } from "react-aria-components";

import type { ClassName } from "@analemma/ui/merge";
import { overlayPanel } from "@analemma/ui/primitives/overlays/overlay-panel-style";
import { tv } from "@analemma/ui/tv";

const popoverPanel = tv({
  base: [
    "flex max-w-full flex-col overflow-clip",
    "rounded-control",
    overlayPanel({ animated: true }),
  ],
  variants: {
    width: {
      trigger: "w-(--trigger-width)",
      content: "w-max min-w-(--trigger-width)",
      sm: "w-56",
      md: "w-72",
    },
    dark: { true: "scheme-dark" },
  },
});

/** 開いたボタンに対して、面を出す向き。 */
export type PopoverPlacement =
  | "bottom"
  | "bottom start"
  | "bottom end"
  | "top"
  | "top start";

/** 面の幅。 */
export type PopoverWidth = "trigger" | "content" | "sm" | "md";

/** `PopoverPanel` に渡す値。 */
type Props = {
  /** 面の幅。 */
  width: PopoverWidth;
  /** 開いたボタンのどちら側に出すか。 */
  placement: PopoverPlacement;
  /** 収まらないときに、反対の側へ出し直すか。 */
  shouldFlip?: boolean;
  /** 暗い配色で開くか。 */
  dark?: boolean;
  /** 外から足すクラス名。 */
  className?: ClassName | undefined;
  /** 面の中身を、閉じていく途中かを受け取って描く関数。 */
  children: (isExiting: boolean) => ReactNode;
};

/** 開いたボタンに添えて浮かべる、Popover の面。 */
export const PopoverPanel = ({
  width,
  placement,
  shouldFlip = true,
  dark = false,
  className,
  children,
}: Props): ReactNode => (
  <Popover
    className={popoverPanel({ width, dark, className })}
    offset={4}
    placement={placement}
    shouldFlip={shouldFlip}
    style={{ zIndex: "var(--z-index-overlay)" }}
  >
    {({ isExiting }) => children(isExiting)}
  </Popover>
);
