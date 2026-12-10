import type { ReactNode } from "react";

import { MenuButton } from "@analemma/ui/primitives/overlays";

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

/** 選んだ行を、段落か見出しに変える操作の一覧を開くボタン。 */
export const HeadingMenu = ({ label, options, onChoose }: Props): ReactNode => (
  <MenuButton
    items={options.map(({ value, label: name }) => ({
      id: value,
      label: name,
    }))}
    label={label}
    onAction={(value) => {
      requestAnimationFrame(() => {
        onChoose(value); // 一覧が開いたボタンに focus を戻した後で、エディタに focus を渡す
      });
    }}
  />
);
