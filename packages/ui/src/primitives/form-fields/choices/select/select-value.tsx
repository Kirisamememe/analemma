import type { ReactNode } from "react";
import { SelectValue as AriaSelectValue } from "react-aria-components";

import { type ClassName, merge } from "@analemma/ui/merge";

type Props = {
  /** 選択中の値を描く中身。 */
  children: ReactNode;
  /** 外から足すクラス名。 */
  className?: ClassName | undefined;
};

/** `SelectRoot` のボタン内で、選択中の値を読み上げと結び付けて描く。 */
export const SelectValue = ({ children, className }: Props): ReactNode => (
  <AriaSelectValue className={merge("min-w-0 truncate", className)}>
    {children}
  </AriaSelectValue>
);
