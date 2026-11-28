import { type ReactNode, useId } from "react";

import { Button } from "@/ui/primitives/button";
import { SelectRoot } from "@/ui/primitives/form-fields/choices/select-root";
import { CountBadge, Icon } from "@/ui/primitives/graphics";
import { ListBoxPopover } from "@/ui/primitives/overlays";
import { tv } from "@/ui/tv";
import { typography } from "@/ui/typography";

const choices = tv({
  slots: {
    group: "inline-flex shrink-0 items-center",
    item: [
      "inline-flex cursor-pointer items-center whitespace-nowrap text-fg-muted",
      "has-focus-visible:focus-ring forced-colors:has-checked:underline",
      typography({ role: "caption" }),
    ],
  },
  variants: {
    variant: {
      match: {
        group: "h-control-sm rounded-full bg-surface-muted p-0.5",
        item: [
          "h-full gap-1 rounded-full px-3",
          "has-checked:bg-surface has-checked:text-fg has-checked:shadow-control",
          "@max-md/library:px-1.5 @max-xs/library:gap-0.5 @max-xs/library:px-0.5",
        ],
      },
      order: {
        group: "ms-auto gap-4 md:gap-2 @max-sm/library:hidden",
        item: [
          "min-h-8 rounded-xs px-1 @max-md/library:px-0",
          "hover:text-fg has-checked:text-fg",
        ],
      },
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

type Props<Value extends string> = {
  /** タグの条件か、写真の並び順か。 */
  variant: "match" | "order";
  /** 選択肢のまとまりの名前。 */
  label: string;
  /** 直接選べる値と表示名。 */
  options: readonly {
    /** 選択肢の値。 */
    value: Value;
    /** 画面に表示する名前。 */
    label: string;
    /** 表示幅が狭いときの短い名前。 */
    shortLabel?: string;
    /** この条件で表示する写真の枚数。 */
    count?: number;
    /** 単位を含む読み上げ用の枚数。 */
    countDescription?: string;
  }[];
  /** 選んでいる値。 */
  value: Value;
  /** 値の変更先。 */
  onChange: (value: Value) => void;
};

/** 一覧で条件や並び順を直接切り替える操作。 */
export const LibraryChoices = <Value extends string>({
  variant,
  label,
  options,
  value,
  onChange,
}: Props<Value>): ReactNode => {
  const name = useId();
  const style = choices({ variant });

  const items = options.map((option) => {
    const selected = value === option.value;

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

    return (
      <label className={style.item()} key={option.value}>
        <input
          type="radio"
          aria-label={option.label}
          aria-describedby={
            option.count === undefined ? undefined : name + option.value
          }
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
        {option.count !== undefined && (
          <CountBadge
            description={option.countDescription ?? String(option.count)}
            count={option.count}
            id={name + option.value}
            compact
          />
        )}
      </label>
    );
  });

  const inline = (
    <fieldset className={style.group()}>
      <legend className="sr-only">{label}</legend>
      {variant === "order" && (
        <span className="text-fg-muted @max-md/library:hidden">
          <Icon name="arrow-down-wide-narrow" size="sm" />
        </span>
      )}
      {items}
    </fieldset>
  );

  if (variant === "match") return inline;

  const current = options.find((option) => option.value === value);
  const triggerLabel = current ? label + " " + current.label : label;

  const choose = (key: string | null) => {
    const next = options.find((option) => option.value === key);

    if (next) onChange(next.value);
  };

  return (
    <>
      {inline}
      <div className="ms-auto hidden shrink-0 @max-sm/library:block">
        <SelectRoot
          aria-label={label}
          value={value}
          isRequired
          onChange={choose}
        >
          <Button
            size="sm"
            tone="quiet"
            icon="arrow-down-wide-narrow"
            aria-label={triggerLabel}
          />
          <ListBoxPopover options={options} heading={label} width="content" />
        </SelectRoot>
      </div>
    </>
  );
};
