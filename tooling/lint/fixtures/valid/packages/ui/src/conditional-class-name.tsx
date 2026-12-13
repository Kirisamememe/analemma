import type { ReactNode } from "react";

type BoxInput = {
  /** 呼び出し元が足す class。 */
  className?: string | false | readonly string[] | undefined;
};

type Props = {
  /** 呼び出し元が足す class。 */
  className?: string | undefined;
  /** 選択中か。 */
  active: boolean;
  /** 内側の部品。 */
  Box: (props: BoxInput) => ReactNode;
};

/** その場の条件とテンプレートリテラルで、className を選ぶ。 */
export const ConditionalClassName = ({
  className,
  active,
  Box,
}: Props): ReactNode => (
  <>
    <span className={active ? "bg-surface" : "bg-canvas"} />
    <span className={active ? "min-w-0" : undefined} />
    <span className={className ?? "min-w-0"} />
    <span className={`min-w-0 ${active ? "grow" : ""}`} />
    <Box className={active && "grow"} />
    <Box className={active ? className : ["min-w-0", "grow"]} />
  </>
);
