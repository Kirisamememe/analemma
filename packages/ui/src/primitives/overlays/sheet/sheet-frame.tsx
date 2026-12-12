import type { ReactNode } from "react";
import {
  Sheet as AriaSheet,
  SheetBackdrop,
  SheetContent,
  SheetOverlay,
} from "react-aria-components";

import { type ClassName, merge } from "@analemma/ui/merge";
import { overlayPanel } from "@analemma/ui/primitives/overlays/overlay-panel-style";

/** `SheetFrame` に渡す値。 */
type Props = {
  /** 開いているか。 */
  isOpen: boolean;
  /** 開け閉めを知らせる関数。 */
  onOpenChange: (isOpen: boolean) => void;
  /** シートを引き出す端。 */
  position?: "start" | "end";
  /** 外の押下・スワイプ・Escape で閉じる操作を止めるか。 */
  isLocked?: boolean;
  /** 見出しを置かないシートの名前。 */
  "aria-label"?: string | undefined;
  /** パネルの幅や面に足すクラス名。 */
  panelClassName?: ClassName | undefined;
  /** 中身に足すクラス名。 */
  className?: ClassName | undefined;
  /** シートの中身。 */
  children: ReactNode;
};

/** 画面の端から引き出すシートの枠。 */
export const SheetFrame = ({
  isOpen,
  onOpenChange,
  position = "end",
  isLocked = false,
  "aria-label": ariaLabel,
  panelClassName,
  className,
  children,
}: Props): ReactNode => (
  <SheetOverlay
    className="z-overlay"
    isOpen={isOpen}
    onOpenChange={onOpenChange}
    position={position}
    preventDismissal={isLocked}
  >
    <SheetBackdrop className="bg-scrim/40" swipeAnimation="backdrop-in" />
    <AriaSheet
      className={merge(
        overlayPanel(),
        "h-full w-sheet max-w-full",
        position === "start" ? "rounded-e-surface" : "rounded-s-surface",
        panelClassName,
      )}
    >
      <SheetContent
        {...(ariaLabel === undefined ? {} : { "aria-label": ariaLabel })}
        className={merge("flex flex-col outline-hidden", className)}
        inert={!isOpen}
      >
        {children}
      </SheetContent>
    </AriaSheet>
  </SheetOverlay>
);
