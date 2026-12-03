import { type ReactNode, useId } from "react";

import { Button } from "@analemma/ui/primitives/button";
import { SelectRoot } from "@analemma/ui/primitives/form-fields/choices/select/select-root";
import { Icon } from "@analemma/ui/primitives/graphics";
import { ListBoxPopover } from "@analemma/ui/primitives/overlays";
import { tv } from "@analemma/ui/tv";

import { LibraryRadio, type LibraryOption } from "./library-radio";

const group = tv({
  base: "inline-flex shrink-0 items-center",
  variants: {
    variant: {
      match: "h-control-sm rounded-full bg-surface-inset p-0.5",
      order: "ms-auto gap-4 md:gap-2 @max-sm/library:hidden",
    },
  },
});

type Props<Value extends string> = {
  /** タグの条件か、画像の並び順か。 */
  variant: "match" | "order";
  /** 選択肢のまとまりの名前。 */
  label: string;
  /** 直接選べる値と表示名。 */
  options: readonly LibraryOption<Value>[];
  /** 読み上げ用の ID を渡して表示する件数。 */
  renderCount?: (value: Value, id: string) => ReactNode;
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
  renderCount,
  onChange,
}: Props<Value>): ReactNode => {
  const name = useId();

  const items = options.map((option) => (
    <LibraryRadio
      key={option.value}
      option={option}
      variant={variant}
      name={name}
      selected={value === option.value}
      renderCount={renderCount}
      onChange={onChange}
    />
  ));

  const inline = (
    <fieldset className={group({ variant })}>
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
