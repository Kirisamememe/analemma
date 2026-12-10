import type { ReactNode } from "react";
import { MenuTrigger } from "react-aria-components";

import type { ClassName } from "@analemma/ui/merge";
import { Button } from "@analemma/ui/primitives/button";
import { Icon } from "@analemma/ui/primitives/graphics";

import { type MenuPopoverItem, MenuPopover } from "./menu-popover";

/** `MenuButton` に並べる操作の1つ。 */
export type MenuButtonItem<Id extends string> = Pick<
  MenuPopoverItem<Id>,
  "id" | "label"
>;

/** `MenuButton` に渡す値。 */
type Props<Id extends string> = {
  /** 開くボタンの文字と、一覧の名前。 */
  label: string;
  /** 並べる操作。 */
  items: readonly MenuButtonItem<Id>[];
  /** 押した操作の値を受け取る関数。 */
  onAction: (id: Id) => void;
  /** 最初から開いておくか。 */
  defaultOpen?: boolean;
  /** 開くボタンに外から足すクラス名。 */
  className?: ClassName | undefined;
};

/** 文字のボタンから開く、操作の一覧。 */
export const MenuButton = <Id extends string>({
  label,
  items,
  onAction,
  defaultOpen = false,
  className,
}: Props<Id>): ReactNode => (
  <MenuTrigger defaultOpen={defaultOpen}>
    <Button className={className} size="sm" tone="quiet">
      {label}
      <Icon name="chevron-down" size="sm" />
    </Button>
    <MenuPopover
      items={items}
      label={label}
      onAction={onAction}
      placement="bottom"
      width="content"
    />
  </MenuTrigger>
);
