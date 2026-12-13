import type { ReactNode } from "react";

type PrefixedProps = {
  /** 表示する文言。 */
  label: string;
};

/** プレフィックス付きの非 export Props を持つ部品。 */
export const Prefixed = ({ label }: PrefixedProps): ReactNode => (
  <span>{label}</span>
);
