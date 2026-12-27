import type { ReactNode } from "react";
import { ProgressBar } from "react-aria-components";

import { type ClassName, merge } from "@analemma/ui/merge";
import { tv } from "@analemma/ui/tv";

const spinner = tv({
  base: "block animate-spin rounded-full border-current border-t-transparent motion-reduce:animate-pulse",
  variants: {
    size: {
      xs: "size-icon-xs border-icon",
      sm: "size-icon-sm border-icon",
      md: "size-icon border-2",
    },
  },
});

type Props = {
  /** 待っていることを伝える、アクセシブルな名前(渡すと `progressbar` として読み上げる)。 */
  label?: string | undefined;
  /** 大きさ(12・14・16px)。 */
  size?: "xs" | "sm" | "md";
  /** 呼び出し元が足す class。 */
  className?: ClassName | undefined;
};

/** 待っていることを示す spinner。 */
export const Spinner = ({
  label,
  size = "md",
  className,
}: Props): ReactNode => {
  const ring = (
    <span
      aria-hidden="true"
      className={spinner({
        size,
        className: label === undefined ? className : undefined,
      })}
    />
  );

  if (label === undefined) return ring;

  return (
    <ProgressBar
      aria-label={label}
      className={merge(className)}
      isIndeterminate
    >
      {ring}
    </ProgressBar>
  );
};
