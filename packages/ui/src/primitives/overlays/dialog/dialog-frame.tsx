import type { ReactNode, Ref } from "react";
import { Dialog as AriaDialog } from "react-aria-components";

import { type ClassName, merge } from "@analemma/ui/merge";
import { OverlayFrame } from "@analemma/ui/primitives/overlays/overlay-frame";

/** `DialogFrame` に渡す値。 */
type Props = {
  /** 開いているか。 */
  isOpen: boolean;
  /** 開け閉めを知らせる関数。 */
  onOpenChange: (isOpen: boolean) => void;
  /** 説明の要素の ID。 */
  descriptionId?: string | undefined;
  /** Escape と backdrop の押下で閉じないか。 */
  isLocked?: boolean | undefined;
  /** backdrop の押下で閉じるか。 */
  isDismissable?: boolean | undefined;
  /** backdrop を押しても、パネルから focus を外さないか。 */
  isFocusHeld?: boolean | undefined;
  /** パネルの最大幅。 */
  size?: "xs" | "md" | undefined;
  /** Dialog 要素の参照。 */
  ref?: Ref<HTMLElement> | undefined;
  /** Dialog の中身。 */
  children: ReactNode;
  /** 外から足すクラス名。 */
  className?: ClassName | undefined;
};

/** 画面の中央に浮かべる、自由なレイアウトの Dialog の枠。 */
export const DialogFrame = ({
  isOpen,
  onOpenChange,
  descriptionId,
  isLocked = false,
  isDismissable = true,
  isFocusHeld = false,
  size = "md",
  ref,
  children,
  className,
}: Props): ReactNode => (
  <OverlayFrame
    isDismissable={isDismissable}
    isFocusHeld={isFocusHeld}
    isLocked={isLocked}
    isOpen={isOpen}
    layout="scroll"
    onOpenChange={onOpenChange}
    size={size}
  >
    <AriaDialog
      {...(descriptionId === undefined
        ? {}
        : { "aria-describedby": descriptionId })}
      {...(ref === undefined ? {} : { ref })}
      className={merge("outline-hidden", className)}
      inert={!isOpen}
    >
      {children}
    </AriaDialog>
  </OverlayFrame>
);
