import type { ReactNode } from "react";

type BoxInput = {
  /** 呼び出し元が足す class。 */
  className?: string | readonly string[] | undefined;
};

type Props = {
  /** 呼び出し元が足す class。 */
  className?: string | readonly string[] | undefined;
  /** 内側の部品。 */
  Box: (props: BoxInput) => ReactNode;
};

/** props.className の形で転送する。 */
export const PropsClassName = (props: Props): ReactNode => (
  <props.Box className={props.className} />
);
