import type { ReactNode } from "react";
import { Menu, MenuItem, MenuTrigger } from "react-aria-components";

import type { ClassName } from "@analemma/ui/merge";
import { Button, type PendingState } from "@analemma/ui/primitives/button";
import { Icon, type IconName } from "@analemma/ui/primitives/graphics";
import { tv } from "@analemma/ui/tv";
import { typography } from "@analemma/ui/typography";

import { PopoverPanel } from "./popover-panel";

const actionMenu = tv({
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

const { menu, item, mark, label: labelStyle } = actionMenu();

/** メニューに並べる操作の1つ。 */
export type ActionMenuItem<Id extends string> = {
  /** 押したときに渡す値。 */
  readonly id: Id;
  /** 操作の名前。 */
  readonly label: string;
  /** 名前の前に添えるアイコン。 */
  readonly icon: IconName;
};

/** `ActionMenu` に渡す値。 */
type ActionMenuProps<Id extends string> = PendingState & {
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
}: ActionMenuProps<Id>): ReactNode => {
  const pending = pendingLabel === undefined ? {} : { isPending, pendingLabel };

  const act = (key: string | number) => {
    const chosen = items.find(({ id }) => id === key);

    if (chosen) onAction(chosen.id);
  };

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
      <PopoverPanel width="menu" placement="bottom end">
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
                <span aria-hidden="true" className={mark()}>
                  <Icon name={action.icon} />
                </span>
                <span className={labelStyle()}>{action.label}</span>
              </MenuItem>
            )}
          </Menu>
        )}
      </PopoverPanel>
    </MenuTrigger>
  );
};
