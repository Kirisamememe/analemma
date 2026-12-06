import type { ReactNode } from "react";
import { Dialog as AriaDialog, Heading } from "react-aria-components";

import type { ClassName } from "@analemma/ui/merge";
import { Button } from "@analemma/ui/primitives/button";
import { OverlayFrame } from "@analemma/ui/primitives/overlays/overlay-frame";
import { tv } from "@analemma/ui/tv";
import { typography } from "@analemma/ui/typography";

import { useModalScrollInsets } from "./hooks/use-modal-scroll-insets";
import { ModalFooter, type ModalFooterSlots } from "./modal-footer";

const modal = tv({
  slots: {
    scroller: [
      "flex min-h-0 min-w-0 flex-col outline-hidden",
      "modal-scroller overflow-y-auto overscroll-y-contain",
    ],
    header: [
      "flex shrink-0 items-center justify-between gap-4",
      "sticky -top-3 z-sticky modal-bar-backdrop px-panel pt-6 pb-3 short-viewport:static",
    ],
    title: [
      "wrap-anywhere text-fg",
      typography({ role: "page" }),
      "modal-title-animation",
    ],
    content: "flex shrink-0 flex-col gap-4 py-4",
  },
});

const { scroller, header, title: titleStyle, content } = modal();

/** `Modal` に渡す値。 */
type ModalProps = {
  /** 開いているか。 */
  isOpen: boolean;
  /** 開け閉めを知らせる関数。 */
  onOpenChange: (isOpen: boolean) => void;
  /** モーダルの名前。 */
  title: string;
  /** 閉じるボタンの、アクセシブルな名前。 */
  closeLabel: string;
  /** 送信中か。 */
  isPending?: boolean;
  /** 本文の最大幅(フォームか、画像などの一覧か)。 */
  width?: "form" | "page";
  /** 本文。 */
  children: ReactNode;
  /** 本文をスクロールしている間も下端に表示する内容。 */
  footer?: ModalFooterSlots;
  /** 外から足すクラス名。 */
  className?: ClassName | undefined;
};

/** 見出しと下端の帯の間で本文をスクロールする、ひとまとまりの作業のためのモーダル。 */
export const Modal = ({
  isOpen,
  onOpenChange,
  title,
  closeLabel,
  isPending = false,
  width = "form",
  children,
  footer,
  className,
}: ModalProps): ReactNode => {
  const { attachHeader, attachFooter } = useModalScrollInsets();

  return (
    <OverlayFrame
      isLocked={isPending}
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      size={width}
    >
      <AriaDialog className={scroller({ className })} inert={!isOpen}>
        <div className={header()} ref={attachHeader}>
          <Heading className={titleStyle()} slot="title">
            {title}
          </Heading>
          <div className="shrink-0">
            <Button
              aria-label={closeLabel}
              icon="x"
              iconWeight="bold"
              isDisabled={isPending}
              onPress={() => {
                onOpenChange(false);
              }}
              rounded="full"
              size="sm"
              tone="quiet"
            />
          </div>
        </div>
        <div className={content()}>{children}</div>
        <ModalFooter
          end={footer?.end}
          ref={attachFooter}
          start={footer?.start}
        />
      </AriaDialog>
    </OverlayFrame>
  );
};
