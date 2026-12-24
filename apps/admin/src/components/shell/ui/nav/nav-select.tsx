import type { ReactNode } from "react";

import { HStack } from "@analemma/ui/layout";
import { Pressable } from "@analemma/ui/primitives/button";
import { SelectRoot, SelectValue } from "@analemma/ui/primitives/form-fields";
import { Icon, type IconName } from "@analemma/ui/primitives/graphics";
import { ListBoxPopover } from "@analemma/ui/primitives/overlays";
import { Text } from "@analemma/ui/typography";

import { navItem } from "./nav-item-style";

/** ナビの選択肢の1つ。 */
export type NavSelectOption<Value extends string> = {
  /** 選択肢の値。 */
  readonly value: Value;
  /** 選択肢のラベル。 */
  readonly label: string;
  /** 一覧で、ラベルの前に添えるアイコン。 */
  readonly icon?: IconName | undefined;
  /** ラベルの言語(画面の言語と違う言語で書いたラベルに付ける)。 */
  readonly lang?: string | undefined;
};

/** ナビの選択に渡す値。 */
type Props<Value extends string> = {
  /** 何を選ぶか(読み上げる名前と、一覧の見出し)。 */
  label: string;
  /** 行に添えるアイコン。 */
  icon: IconName;
  /** 選択肢。 */
  options: readonly NavSelectOption<Value>[];
  /** 選んでいる値。 */
  value: Value;
  /** 選び直したときに呼ぶ関数。 */
  onChange: (value: Value) => void;
};

/** ナビに置く、今の値を出し、押すと上に選択肢の一覧を開く行。 */
export const NavSelect = <Value extends string>({
  label,
  icon,
  options,
  value,
  onChange,
}: Props<Value>): ReactNode => {
  const selected = options.find((option) => option.value === value);

  const select = (key: string | null): void => {
    const next = options.find((option) => option.value === key);

    if (next !== undefined) onChange(next.value);
  };

  return (
    <SelectRoot
      aria-label={label}
      className="group/nav-select"
      containPortal
      isRequired
      onChange={select}
      value={value}
    >
      <Pressable className={navItem({ opensList: true })}>
        <HStack align="center" className="h-full" gap={2} wrap={false}>
          <Icon name={icon} />
          <SelectValue>
            <Text as="span" lang={selected?.lang} truncate variant="body">
              {selected?.label}
            </Text>
          </SelectValue>
          <Icon className="ml-auto shrink-0" name="chevrons-up-down" />
        </HStack>
      </Pressable>
      <ListBoxPopover
        heading={label}
        onOptionPress={(key) => {
          if (key === value) {
            onChange(value);
          }
        }}
        options={options}
        panelClassName="scheme-page"
        placement="top"
      />
    </SelectRoot>
  );
};
