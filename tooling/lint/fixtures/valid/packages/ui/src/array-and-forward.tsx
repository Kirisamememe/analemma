import type { ReactNode } from "react";

type BoxInput = {
  /** 呼び出し元が足す class。 */
  className?: string | readonly string[] | undefined;
  /** 中身。 */
  children?: ReactNode;
};

type Props = {
  /** 呼び出し元が足す class。 */
  className?: string | readonly string[] | undefined;
  /** 選択中か。 */
  active: boolean;
  /** 内側の部品。 */
  Box: (props: BoxInput) => ReactNode;
};

/** 配列の className と受け取った className の転送を使う。 */
export const ArrayAndForward = ({
  className,
  active,
  Box,
}: Props): ReactNode => (
  <>
    <Box className={["min-w-0 grow", "px-4 py-2"]} />
    <Box
      className={[
        "flex min-w-0 grow items-center gap-2",
        "rounded-control bg-surface px-4 py-2",
      ]}
    />
    <Box className={className} />
    <Box className={["min-w-0", active ? "bg-surface" : "bg-canvas"]} />
  </>
);
