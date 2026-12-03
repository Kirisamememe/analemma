import { Fragment, type ReactNode } from "react";
import {
  Menu,
  MenuItem,
  MenuTrigger,
  Popover,
  Separator,
  Text,
} from "react-aria-components";

import { Button } from "@analemma/ui/primitives/button";
import { Icon, type IconName } from "@analemma/ui/primitives/graphics";
import { overlayPanel } from "@analemma/ui/primitives/overlays/overlay-panel-style";
import { tv } from "@analemma/ui/tv";
import { typography } from "@analemma/ui/typography";

const actionMenu = tv({
  slots: {
    popover: [
      "z-overlay w-56 max-w-full overflow-y-auto overscroll-contain",
      "rounded-control",
      overlayPanel({ animated: true }),
    ],
    menu: "flex flex-col gap-1 p-1 outline-hidden",
    item: [
      "flex cursor-default items-start gap-2",
      "rounded-xs px-2 py-1 text-fg outline-hidden",
      "is-hovered:state-hover is-focus-shown:focus-ring-inset is-pressed:state-pressed is-disabled:text-fg-muted",
    ],
    mark: "flex h-5 shrink-0 items-center",
    text: "flex min-w-0 grow flex-col wrap-anywhere",
    description: "text-fg-muted",
    separator: "-mx-1 separator-t",
  },
  variants: {
    danger: { true: { item: "text-danger", mark: "text-danger" } },
  },
});

const { popover, menu, mark, text, description, separator } = actionMenu();

/** メニューに並べる操作の1つ。 */
export type ActionMenuItem<Id extends string> = {
  /** 押したときに渡す値。 */
  readonly id: Id;
  /** 操作の名前。 */
  readonly label: string;
  /** 名前の前に添えるアイコン。 */
  readonly icon: IconName;
  /** 名前の下に添える補足。 */
  readonly description?: string | undefined;
  /** 押せないか。 */
  readonly isDisabled?: boolean | undefined;
  /** 取り消せない操作か(赤で出す)。 */
  readonly danger?: boolean | undefined;
  /** 前の操作との間に区切りを入れるか。 */
  readonly separated?: boolean | undefined;
};

type ActionMenuProps<Id extends string> = {
  /** 開くボタンとメニューの名前(読み上げ)。 */
  label: string;
  /** 並べる操作。 */
  items: readonly ActionMenuItem<Id>[];
  /** 押した操作の値を受け取る関数。 */
  onAction: (id: Id) => void;
  /** 最初から開いておくか。 */
  defaultOpen?: boolean;
};

/** 「…」のボタンと、対象に対する操作を並べたメニュー。 */
export const ActionMenu = <Id extends string>({
  label,
  items,
  onAction,
  defaultOpen = false,
}: ActionMenuProps<Id>): ReactNode => {
  const act = (key: string | number) => {
    const chosen = items.find((item) => item.id === key);

    if (chosen) onAction(chosen.id);
  };

  const entries = items.map((item, index) => ({
    item,
    separated: index > 0 && item.separated === true,
  }));

  return (
    <MenuTrigger defaultOpen={defaultOpen}>
      <Button tone="quiet" size="sm" icon="ellipsis" aria-label={label} />
      <Popover className={popover()} offset={4} placement="bottom end">
        {({ isExiting }) => (
          <Menu
            aria-label={label}
            className={menu()}
            inert={isExiting}
            onAction={act}
          >
            {entries.map(({ item, separated }) => (
              <Fragment key={item.id}>
                {separated && <Separator className={separator()} />}
                <MenuItem
                  className={typography({
                    role: "body",
                    className: actionMenu({ danger: item.danger }).item(),
                  })}
                  id={item.id}
                  isDisabled={item.isDisabled === true}
                  textValue={item.label}
                >
                  <span aria-hidden="true" className={mark()}>
                    <Icon name={item.icon} />
                  </span>
                  <span className={text()}>
                    <Text slot="label">{item.label}</Text>
                    {item.description !== undefined && (
                      <Text
                        className={typography({
                          role: "caption",
                          className: description(),
                        })}
                        slot="description"
                      >
                        {item.description}
                      </Text>
                    )}
                  </span>
                </MenuItem>
              </Fragment>
            ))}
          </Menu>
        )}
      </Popover>
    </MenuTrigger>
  );
};
