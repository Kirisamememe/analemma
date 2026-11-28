import type { ReactNode } from "react";

import { tv } from "@/ui/tv";
import { typography } from "@/ui/typography";

const item = tv({
  base: [
    "inline-flex cursor-pointer items-center whitespace-nowrap text-fg-muted",
    "has-focus-visible:focus-ring forced-colors:has-checked:underline",
    typography({ role: "caption" }),
  ],
  variants: {
    variant: {
      match: [
        "h-full gap-1 rounded-full px-3",
        "has-checked:bg-surface has-checked:text-fg has-checked:shadow-control",
        "@max-md/library:px-1.5 @max-xs/library:gap-0.5 @max-xs/library:px-0.5",
      ],
      order: [
        "min-h-8 rounded-xs px-1 @max-md/library:px-0",
        "hover:text-fg has-checked:text-fg",
      ],
    },
  },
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

/** 一覧の条件か並び順から選べる値。 */
export type LibraryOption<Value extends string> = {
  /** 選択肢の値。 */
  value: Value;
  /** 画面に表示する名前。 */
  label: string;
  /** 表示幅が狭いときの短い名前。 */
  shortLabel?: string;
};

type Props<Value extends string> = {
  /** タグの条件か、写真の並び順か。 */
  variant: "match" | "order";
  /** 同じ条件を選ぶ radio の名前。 */
  name: string;
  /** 選択肢の表示。 */
  option: LibraryOption<Value>;
  /** この選択肢を選んでいるか。 */
  selected: boolean;
  /** 読み上げ用の ID を渡して表示する件数。 */
  renderCount?: ((value: Value, id: string) => ReactNode) | undefined;
  /** 選び直した値を受け取る操作。 */
  onChange: (value: Value) => void;
};

/** 一覧の条件か並び順を選ぶ radio。 */
export const LibraryRadio = <Value extends string>({
  variant,
  name,
  option,
  selected,
  renderCount,
  onChange,
}: Props<Value>): ReactNode => {
  const text = option.shortLabel ? (
    <>
      <span className="@max-sm/library:sr-only">{option.label}</span>
      <span aria-hidden="true" className="hidden @max-sm/library:inline">
        {option.shortLabel}
      </span>
    </>
  ) : (
    option.label
  );

  const descriptionId = name + option.value;

  return (
    <label className={item({ variant })}>
      <input
        type="radio"
        aria-label={option.label}
        aria-describedby={renderCount === undefined ? undefined : descriptionId}
        name={name}
        value={option.value}
        checked={selected}
        className="sr-only"
        onChange={() => {
          onChange(option.value);
        }}
      />
      {variant === "order" ? (
        <span className="inline-grid justify-items-start">
          <span className={orderText({ bold: selected })}>{text}</span>
          <span
            aria-hidden="true"
            className={orderText({ bold: !selected, measure: true })}
          >
            {text}
          </span>
        </span>
      ) : (
        text
      )}
      {renderCount?.(option.value, descriptionId)}
    </label>
  );
};
