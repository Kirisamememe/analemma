import type { ReactNode } from "react";
import { CheckboxField, CheckboxGroup } from "react-aria-components";

import type { ClassName } from "@analemma/ui/merge";
import { tv } from "@analemma/ui/tv";
import { typography } from "@analemma/ui/typography";

import { CheckboxInput } from "./checkbox-input";
import { checkedValues } from "./logic/checked-values";

const checkboxList = tv({
  slots: {
    group: "flex flex-col gap-1",
    row: "rounded-xs px-2 py-1 is-hovered:state-hover is-pressed:state-pressed",
    detail: "ms-auto shrink-0 self-center ps-2 whitespace-nowrap text-fg-muted",
  },
});

const { group, row, detail } = checkboxList();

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

type Props<Value extends string> = {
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
}: Props<Value>): ReactNode => (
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
        <CheckboxInput
          className={typography({ role: "body", className: row() })}
          label={option.label}
        >
          {option.detail !== undefined && (
            <span
              className={typography({ role: "caption", className: detail() })}
            >
              {option.detail}
            </span>
          )}
        </CheckboxInput>
      </CheckboxField>
    ))}
  </CheckboxGroup>
);
