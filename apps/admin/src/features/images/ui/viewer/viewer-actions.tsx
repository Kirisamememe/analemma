import type { ReactNode } from "react";

import { Fieldset } from "@analemma/ui/primitives/form-fields";

/** 画像を操作するボタンの並びに渡す値。 */
type Props = {
  /** 表示と URL の画像が異なり、操作を受け付けないか。 */
  disabled: boolean;
  /** 画像を操作するボタン。 */
  children: ReactNode;
};

/** 画像を送る間、見た目を保って画像の変更を止める操作。 */
export const ViewerActions = ({ disabled, children }: Props): ReactNode => (
  <Fieldset className="contents" isDisabled={disabled}>
    {children}
  </Fieldset>
);
