import type { ReactNode } from "react";

import { merge } from "@analemma/ui/merge";
import { VisuallyHidden } from "@analemma/ui/primitives/visually-hidden";
import { typography } from "@analemma/ui/typography";

type CountBadgeProps = {
  /** 読み上げの説明からバッジを参照する ID。 */
  id: string;
  /** 表示する件数。 */
  count: number;
  /** 単位を含む読み上げ用の件数。 */
  description: string;
  /** 濃い色の選択面に重ねるか。 */
  inverted?: boolean;
};

/** 選択肢に件数を添えるバッジ。 */
export const CountBadge = ({
  id,
  count,
  description,
  inverted = false,
}: CountBadgeProps): ReactNode => (
  <>
    <span
      aria-hidden="true"
      className={merge(
        "inline-flex min-w-5 items-center justify-center rounded-full px-1.5",
        "bg-current/15 tabular-nums",
        typography({ role: "count" }),
        inverted ? "text-on-primary/80" : "text-fg-muted",
      )}
    >
      {count}
    </span>
    <VisuallyHidden id={id}>{description}</VisuallyHidden>
  </>
);
