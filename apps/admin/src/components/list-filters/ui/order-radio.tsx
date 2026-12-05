import type { ReactNode } from "react";

import { VisuallyHidden } from "@analemma/ui/primitives/visually-hidden";
import { tv } from "@analemma/ui/tv";
import { typography } from "@analemma/ui/typography";

const item = tv({
  base: [
    "inline-flex min-h-8 cursor-pointer items-center rounded-xs px-1 whitespace-nowrap text-fg-muted",
    "hover:text-fg has-checked:text-fg @max-md/conditions:px-0",
    "has-focus-visible:focus-ring forced-colors:has-checked:underline",
    typography({ role: "caption" }),
  ],
});

const orderText = tv({
  base: "col-start-1 row-start-1",
  variants: {
    bold: {
      true: [
        typography({ role: "caption-bold" }),
        "underline decoration-2 underline-offset-4",
      ],
    },
    measure: { true: "invisible" },
  },
});

/** 一覧の並び順から選べる値。 */
export type OrderOption<Value extends string> = {
  /** 並び順の値。 */
  value: Value;
  /** 画面に表示する名前。 */
  label: string;
};

type Props<Value extends string> = {
  /** 同じまとまりの radio の名前。 */
  name: string;
  /** 選択肢の表示。 */
  option: OrderOption<Value>;
  /** この並び順を選んでいるか。 */
  selected: boolean;
  /** 選び直した値を受け取る操作。 */
  onChange: (value: Value) => void;
};

/** 一覧の並び順を選ぶ radio。 */
export const OrderRadio = <Value extends string>({
  name,
  option,
  selected,
  onChange,
}: Props<Value>): ReactNode => (
  <label className={item()}>
    <VisuallyHidden>
      <input
        type="radio"
        aria-label={option.label}
        name={name}
        value={option.value}
        checked={selected}
        onChange={() => {
          onChange(option.value);
        }}
      />
    </VisuallyHidden>
    <span className="inline-grid justify-items-start">
      <span className={orderText({ bold: selected })}>{option.label}</span>
      <span
        aria-hidden="true"
        className={orderText({ bold: !selected, measure: true })}
      >
        {option.label}
      </span>
    </span>
  </label>
);
