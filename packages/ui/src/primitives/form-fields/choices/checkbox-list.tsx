import type { ReactNode } from "react";
import {
  CheckboxButton,
  CheckboxField,
  CheckboxGroup,
} from "react-aria-components";

import type { ClassName } from "@analemma/ui/merge";
import { tv } from "@analemma/ui/tv";
import { typography } from "@analemma/ui/typography";

import { CheckMark } from "./check-mark";
import { checkboxBox } from "./choice-mark-style";
import { checkedValues } from "./logic/checked-values";

const checkboxList = tv({
  slots: {
    group: "flex flex-col gap-1",
    row: [
      "group flex cursor-default items-start gap-2",
      "rounded-xs px-2 py-1 text-fg",
      "is-hovered:state-hover is-pressed:state-pressed is-disabled:state-disabled",
    ],
    mark: "flex h-5 shrink-0 items-center",
    label: "min-w-0 grow wrap-anywhere",
    detail: "shrink-0 self-center ps-2 whitespace-nowrap text-fg-muted",
  },
});

const { group, row, mark, label: labelStyle, detail } = checkboxList();

/** チェックの一覧の1つ。 */
export type CheckboxListOption<Value extends string> = {
  /** 選んだときに渡す値。 */
  readonly value: Value;
  /** ラベル。 */
  readonly label: string;
  /** ラベルの後ろに添える補足(件数など)。 */
  readonly detail?: string | undefined;
  /** 選択肢を無効にするか。 */
  readonly isDisabled?: boolean;
};

type CheckboxListProps<Value extends string> = {
  /** 一覧の名前(読み上げ)。 */
  label: string;
  /** 選べる値。 */
  options: readonly CheckboxListOption<Value>[];
  /** チェックしている値。 */
  value: readonly Value[];
  /** チェックを切り替えたときに、チェックしている値を受け取る関数。 */
  onChange: (value: Value[]) => void;
  /** 外から足すクラス名。 */
  className?: ClassName | undefined;
};

/** Popover の中で、いくつでも選べる値をチェックで切り替える一覧。 */
export const CheckboxList = <Value extends string>({
  label,
  options,
  value,
  onChange,
  className,
}: CheckboxListProps<Value>): ReactNode => (
  <CheckboxGroup
    aria-label={label}
    className={group({ className })}
    value={[...value]}
    onChange={(keys) => {
      onChange(checkedValues(options, keys));
    }}
  >
    {options.map((option) => (
      <CheckboxField
        key={option.value}
        value={option.value}
        isDisabled={option.isDisabled ?? false}
      >
        <CheckboxButton
          className={typography({ role: "body", className: row() })}
        >
          <span aria-hidden="true" className={mark()}>
            <span className={checkboxBox()}>
              <CheckMark />
            </span>
          </span>
          <span className={labelStyle()}>{option.label}</span>{" "}
          {option.detail !== undefined && (
            <span
              className={typography({ role: "caption", className: detail() })}
            >
              {option.detail}
            </span>
          )}
        </CheckboxButton>
      </CheckboxField>
    ))}
  </CheckboxGroup>
);
