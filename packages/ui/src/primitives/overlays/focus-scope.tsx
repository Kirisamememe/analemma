import type { ReactNode } from "react";
import { FocusScope as AriaFocusScope } from "react-aria";

/** `FocusScope` に渡す値。 */
type Props = {
  /** 中身。 */
  children: ReactNode;
};

/** 中から開いた Dialog の、focus の戻り先になる範囲。 */
export const FocusScope = ({ children }: Props): ReactNode => (
  <AriaFocusScope>{children}</AriaFocusScope>
);
