import type { ReactNode } from "react";

import { Fieldset } from "@analemma/ui/primitives/form-fields";

/** 画像を操作するボタンの並びに渡す値。 */
type Props = {
  /** 表示と URL の画像が異なり、操作を受け付けないか。 */
  disabled: boolean;
  /** 画像を操作するボタン。 */
  children: ReactNode;
};

/** 前後の画像へ切り替えている間、見た目を保ったまま操作できなくする領域。 */
export const ViewerActions = ({ disabled, children }: Props): ReactNode => (
  <Fieldset className="contents" inert={disabled}>
    {children}
  </Fieldset>
);
