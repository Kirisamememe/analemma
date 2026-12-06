import type { ReactNode } from "react";
import { RadioButton, RadioField, RadioGroup } from "react-aria-components";

import type { ClassName } from "@analemma/ui/merge";
import { tv } from "@analemma/ui/tv";
import { typography } from "@analemma/ui/typography";

import { radioCircle } from "./choice-mark-style";

const radioList = tv({
  slots: {
    group: "flex flex-col gap-1",
    row: [
      "group flex cursor-default items-start gap-2",
      "rounded-xs px-2 py-1 text-fg",
      "is-hovered:state-hover is-pressed:state-pressed is-disabled:state-disabled",
    ],
    mark: "flex h-5 shrink-0 items-center",
    dot: "size-icon opacity-0 transition-opacity group-is-selected:opacity-100",
    label: "min-w-0 grow wrap-anywhere",
    detail: "shrink-0 self-center ps-2 whitespace-nowrap text-fg-muted",
  },
});

const { group, row, mark, dot, label: labelStyle, detail } = radioList();

/** 1つだけ選べる一覧の1つ。 */
export type RadioListOption<Value extends string> = {
  /** 選んだときに渡す値。 */
  readonly value: Value;
  /** ラベル。 */
  readonly label: string;
  /** ラベルの後ろに添える補足(件数など)。 */
  readonly detail?: string | undefined;
};

type RadioListProps<Value extends string> = {
  /** 一覧の名前(読み上げ)。 */
  label: string;
  /** 選べる値。 */
  options: readonly RadioListOption<Value>[];
  /** 選んでいる値。 */
  value: Value;
  /** 選び直した値を受け取る関数。 */
  onChange: (value: Value) => void;
  /** 外から足すクラス名。 */
  className?: ClassName | undefined;
};

/** Popover の中で、1つだけ選べる値を切り替える一覧。 */
export const RadioList = <Value extends string>({
  label,
  options,
  value,
  onChange,
  className,
}: RadioListProps<Value>): ReactNode => {
  const choose = (key: string) => {
    const next = options.find((option) => option.value === key);

    if (next) onChange(next.value);
  };

  return (
    <RadioGroup
      aria-label={label}
      className={group({ className })}
      value={value}
      onChange={choose}
    >
      {options.map((option) => (
        <RadioField key={option.value} value={option.value}>
          <RadioButton
            className={typography({ role: "body", className: row() })}
          >
            <span aria-hidden="true" className={mark()}>
              <span className={radioCircle()}>
                <svg className={dot()} fill="none" viewBox="0 0 16 16">
                  <circle cx="8" cy="8" r="3" fill="currentColor" />
                </svg>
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
          </RadioButton>
        </RadioField>
      ))}
    </RadioGroup>
  );
};
