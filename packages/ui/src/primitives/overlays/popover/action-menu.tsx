import type { ReactNode } from "react";
import { MenuTrigger } from "react-aria-components";

import type { ClassName } from "@analemma/ui/merge";
import { Button, type PendingState } from "@analemma/ui/primitives/button";
import type { IconName } from "@analemma/ui/primitives/graphics";

import { type MenuPopoverItem, MenuPopover } from "./menu-popover";

/** メニューに並べる操作の1つ。 */
export type ActionMenuItem<Id extends string> = MenuPopoverItem<Id> & {
  /** 名前の前に添えるアイコン。 */
  readonly icon: IconName;
};

/** `ActionMenu` に渡す値。 */
type Props<Id extends string> = PendingState & {
  /** 開くボタンとメニューの名前(読み上げ)。 */
  label: string;
  /** 並べる操作。 */
  items: readonly ActionMenuItem<Id>[];
  /** 押した操作の値を受け取る関数。 */
  onAction: (id: Id) => void;
  /** 最初から開いておくか。 */
  defaultOpen?: boolean;
  /** 開くボタンに外から足すクラス名。 */
  className?: ClassName | undefined;
};

/** 「…」のボタンと、対象に対する操作を並べたメニュー。 */
export const ActionMenu = <Id extends string>({
  label,
  items,
  onAction,
  defaultOpen = false,
  isPending = false,
  pendingLabel,
  className,
}: Props<Id>): ReactNode => {
  const pending = pendingLabel === undefined ? {} : { isPending, pendingLabel };

  return (
    <MenuTrigger defaultOpen={defaultOpen}>
      <Button
        aria-label={label}
        className={className}
        icon="ellipsis"
        size="sm"
        tone="quiet"
        {...pending}
      />
      <MenuPopover
        items={items}
        label={label}
        onAction={onAction}
        placement="bottom end"
        width="menu"
      />
    </MenuTrigger>
  );
};
