import type { ReactNode } from "react";

/** `Field` に渡す値。 */
type Props = {
  /** 開いたときに focus を受け取るか。 */
  readonly autoFocus: boolean;
};

const Field = ({ autoFocus }: Props): ReactNode => (
  <span>{String(autoFocus)}</span>
);

/** 部品に autoFocus を渡す欄。 */
export const FocusedField = (): ReactNode => <Field autoFocus />;
