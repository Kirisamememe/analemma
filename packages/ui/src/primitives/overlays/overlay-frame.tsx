import type { ReactNode } from "react";
import { Modal, ModalOverlay } from "react-aria-components";

import { tv } from "@analemma/ui/tv";

import { overlayPanel } from "./overlay-panel-style";

const frame = tv({
  slots: {
    backdrop: [
      "fixed top-0 left-0 z-overlay h-(--visual-viewport-height) w-full p-4",
      "flex items-center justify-center",
      "dialog-backdrop-animation bg-scrim/40",
    ],
    panel: [
      "max-h-full w-full rounded-surface",
      overlayPanel({ animated: true }),
    ],
  },
  variants: {
    size: {
      xs: { panel: "max-w-xs" },
      md: { panel: "max-w-md" },
      xl: { panel: "max-w-xl" },
      "2xl": { panel: "max-w-2xl" },
    },
    layout: {
      scroll: { panel: "overflow-y-auto" },
      column: { panel: "relative flex flex-col overflow-hidden" },
    },
  },
});

/** `OverlayFrame` に渡す値。 */
type Props = {
  /** 開いているか。 */
  isOpen: boolean;
  /** 開け閉めを知らせる関数。 */
  onOpenChange: (isOpen: boolean) => void;
  /** 閉じる動きが終わり、画面から消えたときに呼ぶ関数。 */
  onClosed?: (() => void) | undefined;
  /** Escape と backdrop の押下で閉じないか。 */
  isLocked: boolean;
  /** backdrop の押下で閉じるか。 */
  isDismissable?: boolean | undefined;
  /** パネルの最大幅。 */
  size: "xs" | "md" | "xl" | "2xl";
  /** パネルの並びとはみ出しの扱い。 */
  layout: "scroll" | "column";
  /** パネルの中身。 */
  children: ReactNode;
};

/** 画面を backdrop で覆い、その中央にパネルを浮かべる枠。 */
export const OverlayFrame = ({
  isOpen,
  onOpenChange,
  onClosed,
  isLocked,
  isDismissable = true,
  size,
  layout,
  children,
}: Props): ReactNode => {
  const { backdrop, panel } = frame({ layout, size });

  const watch = (element: HTMLElement | null) => {
    if (element === null) return;

    return () => {
      queueMicrotask(() => {
        if (!element.isConnected) onClosed?.(); // 関数が替わって ref を付け直しただけなら、まだ画面にある
      });
    };
  };

  return (
    <ModalOverlay
      className={backdrop()}
      isDismissable={isOpen && !isLocked && isDismissable}
      isKeyboardDismissDisabled={isLocked}
      isOpen={isOpen}
      onOpenChange={onOpenChange}
    >
      <Modal className={panel()} ref={watch}>
        {children}
      </Modal>
    </ModalOverlay>
  );
};
