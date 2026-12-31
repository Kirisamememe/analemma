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
      "flex shrink-0 items-start justify-between gap-4 px-panel pt-6 pb-4",
      "sticky -top-2 z-sticky surface-translucent short-viewport:static",
      typography({ role: "page" }),
      "modal-title-animation",
    ],
    title: "wrap-anywhere text-fg",
    close: "flex h-lh shrink-0 items-center",
    content: "flex shrink-0 flex-col gap-4",
  },
});

const { scroller, header, title: titleStyle, close, content } = modal();

/** `Modal` に渡す値。 */
type Props = {
  /** 開いているか。 */
  isOpen: boolean;
  /** 開け閉めを知らせる関数。 */
  onOpenChange: (isOpen: boolean) => void;
  /** 閉じる動きが終わり、画面から消えたときに呼ぶ関数。 */
  onClosed?: (() => void) | undefined;
  /** モーダルの名前。 */
  title: string;
  /** 閉じるボタンの、アクセシブルな名前。 */
  closeLabel: string;
  /** 送信中か。 */
  isPending?: boolean;
  /** 本文の最大幅。 */
  size?: "xl" | "2xl";
  /** 本文。 */
  children: ReactNode;
  /** 本文をスクロールしている間も下端に表示する内容。 */
  footer?: ModalFooterSlots;
  /** スクロール領域に、外から足すクラス名。 */
  className?: ClassName | undefined;
  /** 本文に、外から足すクラス名。 */
  contentClassName?: ClassName | undefined;
};

/** 見出しとフッターの間で本文をスクロールする、ひとまとまりの作業のためのモーダル。 */
export const Modal = ({
  isOpen,
  onOpenChange,
  onClosed,
  title,
  closeLabel,
  isPending = false,
  size = "xl",
  children,
  footer,
  className,
  contentClassName,
}: Props): ReactNode => {
  const { attachHeader, attachFooter } = useModalScrollInsets();

  return (
    <OverlayFrame
      isLocked={isPending}
      isOpen={isOpen}
      layout="column"
      onClosed={onClosed}
      onOpenChange={onOpenChange}
      size={size}
    >
      <AriaDialog className={scroller({ className })} inert={!isOpen}>
        <div className={header()} ref={attachHeader}>
          <Heading className={titleStyle()} slot="title">
            {title}
          </Heading>
          <div className={close()}>
            <Button
              aria-label={closeLabel}
              className="h-7"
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
        <div className={content({ className: contentClassName })}>
          {children}
        </div>
        <ModalFooter
          end={footer?.end}
          ref={attachFooter}
          start={footer?.start}
        />
      </AriaDialog>
    </OverlayFrame>
  );
};
