import type { ReactNode } from "react";
import { ListBox, ListBoxItem } from "react-aria-components";

import type { ClassName } from "@analemma/ui/merge";
import { Icon, type IconName } from "@analemma/ui/primitives/graphics";
import { tv } from "@analemma/ui/tv";
import { typography } from "@analemma/ui/typography";

import { PopoverPanel } from "./popover-panel";

const listBoxPopover = tv({
  slots: {
    heading: "shrink-0 px-3 pt-2 text-fg-muted",
    list: [
      "flex min-h-0 flex-col gap-1 p-1 outline-hidden",
      "overflow-y-auto overscroll-contain",
    ],
    option: [
      "group flex items-start gap-2",
      "rounded-xs px-2 py-1 text-fg outline-hidden",
      "is-hovered:state-hover is-focus-shown:focus-ring-inset is-pressed:state-pressed is-selected:bg-fg/10",
    ],
    mark: "flex h-5 shrink-0 items-center",
  },
});

const { heading: headingStyle, list, option, mark } = listBoxPopover();

/** 選択肢の一覧の1つ。 */
export type ListBoxOption = {
  /** 選択肢の値。 */
  readonly value: string;
  /** 選択肢のラベル。 */
  readonly label: string;
  /** ラベルの前に添えるアイコン。 */
  readonly icon?: IconName | undefined;
  /** ラベルの言語(画面の言語と違う言語で書いたラベルに付ける)。 */
  readonly lang?: string | undefined;
};

/** 選択肢の一覧に渡す値。 */
type Props = {
  /** 一覧の幅をボタンか選択肢の文言に合わせる。 */
  width?: "trigger" | "content";
  /** 選択肢。 */
  options: readonly ListBoxOption[];
  /** 開くボタンのどちら側に出すか。 */
  placement?: "bottom" | "top";
  /** 一覧の上に出す見出し(読み上げでは、一覧の名前が伝える)。 */
  heading?: string | undefined;
  /** 押した選択肢の値を受け取る関数。 */
  onOptionPress?: (value: string) => void;
  /** 面に足すクラス名。 */
  panelClassName?: ClassName | undefined;
  /** 一覧に足すクラス名。 */
  className?: ClassName | undefined;
};

/** Select の選択肢の一覧を出す Popover。 */
export const ListBoxPopover = ({
  options,
  placement = "bottom",
  width = "trigger",
  heading,
  onOptionPress,
  panelClassName,
  className,
}: Props): ReactNode => (
  <PopoverPanel className={panelClassName} width={width} placement={placement}>
    {(isExiting) => (
      <>
        {heading !== undefined && (
          <p
            aria-hidden="true"
            className={typography({
              role: "caption",
              className: headingStyle(),
            })}
          >
            {heading}
          </p>
        )}
        <ListBox
          className={list({ className })}
          dependencies={[onOptionPress]}
          inert={isExiting}
          items={options}
        >
          {({ value, label, icon, lang }) => (
            <ListBoxItem
              className={typography({ role: "body", className: option() })}
              id={value}
              lang={lang}
              onPressStart={(event) => {
                if (event.pointerType === "keyboard") {
                  onOptionPress?.(value);
                }
              }}
              onPressUp={(event) => {
                if (event.pointerType !== "keyboard") {
                  onOptionPress?.(value);
                }
              }}
              textValue={label}
            >
              {icon !== undefined && (
                <span className={mark()}>
                  <Icon name={icon} />
                </span>
              )}
              <span className="min-w-0 grow wrap-anywhere">{label}</span>
              <span
                className={mark({
                  className: "opacity-0 group-is-selected:opacity-100",
                })}
              >
                <Icon name="check" />
              </span>
            </ListBoxItem>
          )}
        </ListBox>
      </>
    )}
  </PopoverPanel>
);
