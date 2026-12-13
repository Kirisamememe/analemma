import type { ReactNode } from "react";

/** `PlainList` に渡す値。 */
type Props = {
  /** 一覧の項目。 */
  readonly children: ReactNode;
};

/** マーカーを消した一覧。 */
export const PlainList = ({ children }: Props): ReactNode => (
  <ul className="list-none" role="list">
    {children}
  </ul>
);
