import type { ReactNode } from "react";

/** フィールドを包む要素に渡す値。 */
type Props = {
  /** 要素の ID。 */
  id: string;
  /** フィールド。 */
  children: ReactNode;
};

/** 情報の欄からスクロールするときの移動先になる、フィールドを包む要素。 */
export const FieldAnchor = ({ id, children }: Props): ReactNode => (
  <div id={id}>{children}</div>
);
