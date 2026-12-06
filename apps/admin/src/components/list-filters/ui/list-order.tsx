import { type ReactNode, useId } from "react";

import { Cluster } from "@analemma/ui/layout/cluster";
import { Button } from "@analemma/ui/primitives/button";
import { SelectRoot } from "@analemma/ui/primitives/form-fields/choices/select/select-root";
import { Icon } from "@analemma/ui/primitives/graphics";
import { ListBoxPopover } from "@analemma/ui/primitives/overlays";
import { VisuallyHidden } from "@analemma/ui/primitives/visually-hidden";

import { OrderRadio, type OrderOption } from "./order-radio";

type Props<Value extends string> = {
  /** 選択肢のまとまりの名前。 */
  label: string;
  /** 直接選べる並び順と表示名。 */
  options: readonly OrderOption<Value>[];
  /** 選んでいる並び順。 */
  value: Value;
  /** 並び順の変更先。 */
  onChange: (value: Value) => void;
};

/** 一覧の並び順を切り替える操作。 */
export const ListOrder = <Value extends string>({
  label,
  options,
  value,
  onChange,
}: Props<Value>): ReactNode => {
  const name = useId();

  const items = options.map((option) => (
    <OrderRadio
      key={option.value}
      option={option}
      name={name}
      selected={value === option.value}
      onChange={onChange}
    />
  ));

  const current = options.find((option) => option.value === value);
  const triggerLabel = current ? label + " " + current.label : label;

  const choose = (key: string | null) => {
    const next = options.find((option) => option.value === key);

    if (next) onChange(next.value);
  };

  return (
    <>
      <Cluster
        as="fieldset"
        className="ms-auto shrink-0 md:gap-2 @max-sm/conditions:hidden"
        gap={4}
        inline
        wrap={false}
      >
        <VisuallyHidden as="legend">{label}</VisuallyHidden>
        <span className="text-fg-muted @max-md/conditions:hidden">
          <Icon name="arrow-down-wide-narrow" size="sm" />
        </span>
        {items}
      </Cluster>
      <div className="ms-auto hidden shrink-0 @max-sm/conditions:block">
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
