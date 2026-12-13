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

/** 別名で受け取った className を転送する。 */
export const RenamedClassName = ({
  className: extra,
  Box,
}: Props): ReactNode => <Box className={extra} />;
