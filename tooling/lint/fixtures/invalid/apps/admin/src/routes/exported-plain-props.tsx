import type { ReactNode } from "react";

/** export するのに prefix の無い Props。 */
export type Props = {
  /** 表示する文言。 */
  label: string;
};

/** export する Props の名前が短すぎる部品。 */
export const ExportedPlainProps = ({ label }: Props): ReactNode => (
  <span>{label}</span>
);
