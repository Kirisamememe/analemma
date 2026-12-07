import type { ReactNode } from "react";

/** 配下の操作と読み上げを一時的に止める境界に渡す値。 */
type Props = {
  /** 操作と読み上げを止めるか。 */
  inert?: boolean | undefined;
  /** 境界の中身。 */
  children: ReactNode;
};

/** 配下の操作と読み上げを一時的に止める境界。 */
export const InertScope = ({ inert, children }: Props): ReactNode => (
  <div inert={inert}>{children}</div>
);
