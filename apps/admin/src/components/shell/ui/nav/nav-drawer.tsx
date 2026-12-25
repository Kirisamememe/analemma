import type { ReactNode } from "react";

import { HStack } from "@analemma/ui/layout";
import { Button } from "@analemma/ui/primitives/button";
import { SheetFrame } from "@analemma/ui/primitives/overlays";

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
    <Button
      aria-expanded={isOpen}
      aria-label={openLabel}
      className="size-10 shrink-0 is-focus-shown:focus-ring-current"
      icon="menu"
      onPress={() => {
        onOpenChange(true);
      }}
      tone="quiet"
    />
    <SheetFrame
      aria-label={label}
      className="overflow-y-auto scheme-dark"
      isLocked={isPending}
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      panelClassName="w-60 bg-surface-strong"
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
        <Button
          aria-label={closeLabel}
          className="size-10 shrink-0 is-focus-shown:focus-ring-current"
          icon="x"
          isDisabled={isPending}
          onPress={() => {
            onOpenChange(false);
          }}
          tone="quiet"
        />
      </HStack>
      {children}
    </SheetFrame>
  </>
);
