import type { ReactNode } from "react";
import { Popover } from "react-aria-components";

import { overlayPanel } from "@analemma/ui/primitives/overlays/overlay-panel-style";
import { tv } from "@analemma/ui/tv";

const popoverPanel = tv({
  base: [
    "z-overlay flex max-w-full flex-col overflow-clip",
    "rounded-control",
    overlayPanel({ animated: true }),
  ],
  variants: {
    width: {
      trigger: "w-(--trigger-width)",
      content: "w-max min-w-(--trigger-width)",
      menu: "w-56",
      panel: "w-72",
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

/** 面の幅(開いたボタン・選択肢の文言・操作のメニュー・条件を選ぶ面)。 */
export type PopoverWidth = "trigger" | "content" | "menu" | "panel";

/** `PopoverPanel` に渡す値。 */
type PopoverPanelProps = {
  /** 面の幅。 */
  width: PopoverWidth;
  /** 開いたボタンのどちら側に出すか。 */
  placement: PopoverPlacement;
  /** 収まらないときに、反対の側へ出し直すか。 */
  shouldFlip?: boolean;
  /** 暗い配色で開くか。 */
  dark?: boolean;
  /** 面の中身を、閉じていく途中かを受け取って描く関数。 */
  children: (isExiting: boolean) => ReactNode;
};

/** 開いたボタンに添えて浮かべる、Popover の面。 */
export const PopoverPanel = ({
  width,
  placement,
  shouldFlip = true,
  dark = false,
  children,
}: PopoverPanelProps): ReactNode => (
  <Popover
    className={popoverPanel({ width, dark })}
    offset={4}
    placement={placement}
    shouldFlip={shouldFlip}
  >
    {({ isExiting }) => children(isExiting)}
  </Popover>
);
