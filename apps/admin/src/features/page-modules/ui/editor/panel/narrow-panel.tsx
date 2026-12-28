import type { ReactNode } from "react";

import { Button } from "@analemma/ui/primitives/button";
import { Popover } from "@analemma/ui/primitives/overlays";

/** 狭い画面で情報の欄を開くボタンに渡す値。 */
type Props = {
  /** ボタンと欄の名前。 */
  label: string;
  /** 開いているか。 */
  isOpen: boolean;
  /** 開閉が変わるときに呼ぶ関数。 */
  onOpenChange: (isOpen: boolean) => void;
  /** 欄の中身。 */
  children: ReactNode;
};

/** 情報の欄を右に置けない狭い画面でだけ出す、欄を Popover で開くボタン。 */
export const NarrowPanel = ({
  label,
  isOpen,
  onOpenChange,
  children,
}: Props): ReactNode => (
  <Popover
    className="px-6"
    isOpen={isOpen}
    label={label}
    onOpenChange={onOpenChange}
    panelClassName="w-info-popover inert:invisible"
    placement="bottom end"
    trigger={
      <Button aria-label={label} className="@md:hidden" icon="info" size="sm" />
    }
  >
    {children}
  </Popover>
);
