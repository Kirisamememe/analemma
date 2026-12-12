import type { ReactNode } from "react";

import { HStack } from "@analemma/ui/layout";
import { Pressable } from "@analemma/ui/primitives/button";
import { Icon } from "@analemma/ui/primitives/graphics";
import { SheetFrame } from "@analemma/ui/primitives/overlays";
import { tv } from "@analemma/ui/tv";

const iconButton = tv({
  base: [
    "grid size-10 shrink-0 place-items-center rounded-control text-fg transition",
    "is-hovered:state-hover is-pressed:state-pressed is-disabled:state-disabled",
  ],
});

/** ナビの drawer に渡す値。 */
export type NavDrawerProps = {
  /** Dialog の名前。 */
  label: string;
  /** 開くボタンの、アクセシブルな名前。 */
  openLabel: string;
  /** 閉じるボタンの、アクセシブルな名前。 */
  closeLabel: string;
  /** 閉じるボタンと並べて、上の段に描く見出し。 */
  heading: ReactNode;
  /** 開いているか。 */
  isOpen: boolean;
  /** 送信中か。 */
  isPending?: boolean;
  /** 開け閉めを知らせる関数。 */
  onOpenChange: (isOpen: boolean) => void;
  /** drawer の中身。 */
  children: ReactNode;
};

/** ナビを左から引き出す drawer。 */
export const NavDrawer = ({
  label,
  openLabel,
  closeLabel,
  heading,
  isOpen,
  isPending = false,
  onOpenChange,
  children,
}: NavDrawerProps): ReactNode => (
  <>
    <Pressable
      aria-expanded={isOpen}
      aria-label={openLabel}
      className={iconButton()}
      onPress={() => {
        onOpenChange(true);
      }}
    >
      <Icon name="menu" />
    </Pressable>
    <SheetFrame
      aria-label={label}
      className="overflow-y-auto"
      isLocked={isPending}
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      panelClassName="w-60 bg-surface-sunken"
      position="start"
    >
      <HStack
        align="center"
        className="h-14 shrink-0 ps-4 pe-3"
        gap={0}
        justify="between"
        wrap={false}
      >
        {heading}
        <Pressable
          aria-label={closeLabel}
          className={iconButton()}
          isDisabled={isPending}
          onPress={() => {
            onOpenChange(false);
          }}
        >
          <Icon name="x" />
        </Pressable>
      </HStack>
      {children}
    </SheetFrame>
  </>
);
