import type { ReactNode } from "react";
import { Menu, MenuItem } from "react-aria-components";

import { Icon, type IconName } from "@analemma/ui/primitives/graphics";
import { tv } from "@analemma/ui/tv";
import { typography } from "@analemma/ui/typography";

import {
  type PopoverPlacement,
  type PopoverWidth,
  PopoverPanel,
} from "./popover-panel";

const menuPopover = tv({
  slots: {
    menu: [
      "flex min-h-0 flex-col gap-1 p-1 outline-hidden",
      "overflow-y-auto overscroll-contain",
    ],
    item: [
      "flex cursor-default items-start gap-2",
      "rounded-xs px-2 py-1 text-fg outline-hidden",
      "is-hovered:state-hover is-focus-shown:focus-ring-inset is-pressed:state-pressed",
    ],
    mark: "flex h-5 shrink-0 items-center",
    label: "min-w-0 grow wrap-anywhere",
  },
});

const { menu, item, mark, label: labelStyle } = menuPopover();

/** 操作の一覧に並べる操作の1つ。 */
export type MenuPopoverItem<Id extends string> = {
  /** 押したときに渡す値。 */
  readonly id: Id;
  /** 操作の名前。 */
  readonly label: string;
  /** 名前の前に添えるアイコン。 */
  readonly icon?: IconName | undefined;
};

/** `MenuPopover` に渡す値。 */
type Props<Id extends string> = {
  /** 一覧の名前(読み上げ)。 */
  label: string;
  /** 並べる操作。 */
  items: readonly MenuPopoverItem<Id>[];
  /** 押した操作の値を受け取る関数。 */
  onAction: (id: Id) => void;
  /** 面の幅。 */
  width: PopoverWidth;
  /** 開いたボタンのどちら側に出すか。 */
  placement: PopoverPlacement;
};

/** `MenuTrigger` の中で、開いたボタンに添えて出す操作の一覧。 */
export const MenuPopover = <Id extends string>({
  label,
  items,
  onAction,
  width,
  placement,
}: Props<Id>): ReactNode => {
  const act = (key: string | number) => {
    const chosen = items.find(({ id }) => id === key);

    if (chosen) onAction(chosen.id);
  };

  return (
    <PopoverPanel width={width} placement={placement}>
      {(isExiting) => (
        <Menu
          aria-label={label}
          className={menu()}
          inert={isExiting}
          items={items}
          onAction={act}
        >
          {(action) => (
            <MenuItem
              className={typography({ role: "body", className: item() })}
              id={action.id}
              textValue={action.label}
            >
              {action.icon !== undefined && (
                <span aria-hidden="true" className={mark()}>
                  <Icon name={action.icon} />
                </span>
              )}
              <span className={labelStyle()}>{action.label}</span>
            </MenuItem>
          )}
        </Menu>
      )}
    </PopoverPanel>
  );
};
