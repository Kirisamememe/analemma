import type { ReactNode } from "react";

import { type ClassName, merge } from "@analemma/ui/merge";

type SpinnerProps = {
  /** 呼び出し元が足す class。 */
  className?: ClassName | undefined;
};

/** 待っていることを示す spinner(スクリーンリーダーには出さない)。 */
export const Spinner = ({ className }: SpinnerProps): ReactNode => (
  <span
    aria-hidden="true"
    className={merge(
      "block size-icon animate-spin rounded-full",
      "border-2 border-current border-t-transparent motion-reduce:animate-pulse",
      className,
    )}
  />
);
