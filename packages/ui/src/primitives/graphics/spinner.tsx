import type { ReactNode } from "react";
import { ProgressBar } from "react-aria-components";

import { type ClassName, merge } from "@analemma/ui/merge";

type Props = {
  /** 待っていることを伝える、アクセシブルな名前(渡すと `progressbar` として読み上げる)。 */
  label?: string | undefined;
  /** 呼び出し元が足す class。 */
  className?: ClassName | undefined;
};

/** 待っていることを示す spinner。 */
export const Spinner = ({ label, className }: Props): ReactNode => {
  const ring = (
    <span
      aria-hidden="true"
      className={merge(
        "block size-icon animate-spin rounded-full",
        "border-2 border-current border-t-transparent motion-reduce:animate-pulse",
        label === undefined ? className : undefined,
      )}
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
