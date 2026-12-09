import type { ReactNode } from "react";
import {
  Sheet as AriaSheet,
  Heading,
  SheetBackdrop,
  SheetContent,
  SheetOverlay,
} from "react-aria-components";

import { HStack, VStack } from "@analemma/ui/layout";
import { type ClassName, merge } from "@analemma/ui/merge";
import { Button } from "@analemma/ui/primitives/button";
import { ScrollView } from "@analemma/ui/primitives/navigation/scroll/scroll-view";
import { overlayPanel } from "@analemma/ui/primitives/overlays/overlay-panel-style";
import { typography } from "@analemma/ui/typography";

/** `Sheet` に渡す値。 */
type Props = {
  /** 開いているか。 */
  isOpen: boolean;
  /** 開け閉めを知らせる関数。 */
  onOpenChange: (isOpen: boolean) => void;
  /** シートの名前。 */
  title: string;
  /** 閉じるボタンの、アクセシブルな名前。 */
  closeLabel: string;
  /** 見出しの下で、縦に並べてスクロールする中身。 */
  children: ReactNode;
  /** 外から足すクラス名。 */
  className?: ClassName | undefined;
};

/** 画面の終わりの端から引き出し、見出しの下で中身を縦にスクロールするシート。 */
export const Sheet = ({
  isOpen,
  onOpenChange,
  title,
  closeLabel,
  children,
  className,
}: Props): ReactNode => (
  <SheetOverlay
    className="z-overlay"
    isOpen={isOpen}
    onOpenChange={onOpenChange}
    position="end"
  >
    <SheetBackdrop className="bg-scrim/40" swipeAnimation="backdrop-in" />
    <AriaSheet
      className={merge(
        "h-full w-75 max-w-full rounded-s-surface",
        overlayPanel(),
      )}
    >
      <SheetContent
        className={merge("flex flex-col outline-hidden", className)}
        inert={!isOpen}
      >
        <HStack
          align="center"
          className="min-h-nav-bar shrink-0 px-4 py-2"
          gap={4}
          justify="between"
          wrap={false}
        >
          <Heading
            className={merge("wrap-anywhere", typography({ role: "dialog" }))}
            slot="title"
          >
            {title}
          </Heading>
          <Button
            aria-label={closeLabel}
            icon="x"
            iconWeight="bold"
            onPress={() => {
              onOpenChange(false);
            }}
            rounded="full"
            size="sm"
            tone="quiet"
          />
        </HStack>
        <ScrollView label={title} orientation="vertical" scrollbar="overlay">
          <VStack className="px-4 pt-2 pb-6" gap={6}>
            {children}
          </VStack>
        </ScrollView>
      </SheetContent>
    </AriaSheet>
  </SheetOverlay>
);
