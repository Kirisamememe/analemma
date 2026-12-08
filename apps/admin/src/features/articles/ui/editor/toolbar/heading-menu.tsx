import type { ReactNode } from "react";

import { Button } from "@analemma/ui/primitives/button";
import { SelectRoot } from "@analemma/ui/primitives/form-fields/choices/select/select-root";
import { Icon } from "@analemma/ui/primitives/graphics";
import { ListBoxPopover } from "@analemma/ui/primitives/overlays";

/** 見出しの深さの選択肢。 */
export type HeadingOption = {
  /** 選んだときに渡す値。 */
  readonly value: string;
  /** 選択肢の名前。 */
  readonly label: string;
};

/** 見出しの深さを選ぶ操作に渡す値。 */
type Props = {
  /** 操作の名前。 */
  label: string;
  /** 段落と、見出しの深さの選択肢。 */
  options: readonly HeadingOption[];
  /** 選んだ選択肢の値を受け取る。 */
  onChoose: (value: string) => void;
};

/** 選んだ行を、段落か見出しに変える選択肢を開くボタン。 */
export const HeadingMenu = ({ label, options, onChoose }: Props): ReactNode => (
  <SelectRoot
    aria-label={label}
    value={null}
    onChange={(value) => {
      if (value !== null) {
        requestAnimationFrame(() => {
          onChoose(value);
        });
      }
    }}
  >
    <Button size="sm" tone="quiet">
      {label}
      <Icon name="chevron-down" size="sm" />
    </Button>
    <ListBoxPopover options={options} width="content" />
  </SelectRoot>
);
