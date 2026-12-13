import type { ReactNode } from "react";

type Props = {
  /** タグの列か、タグの列を読み込めなかった知らせ。 */
  children: ReactNode;
};

/** タグが揃う前から、タグの列の1行分の高さを取る欄。 */
export const TagRailSlot = ({ children }: Props): ReactNode => (
  <div className="min-h-10">{children}</div>
);
