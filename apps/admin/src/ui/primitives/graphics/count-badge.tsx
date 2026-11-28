import type { ReactNode } from "react";

import { tv } from "@/ui/tv";
import { typography } from "@/ui/typography";

const badge = tv({
  base: [
    "inline-flex min-w-5 items-center justify-center rounded-full px-1.5",
    "bg-current/15 tabular-nums",
    typography({ role: "count" }),
  ],
  variants: {
    compact: { true: "min-w-4 px-1" },
    selected: {
      true: "text-on-primary/80",
      false: "text-fg-muted",
    },
  },
});

type CountBadgeProps = {
  /** 読み上げの説明からバッジを参照する ID。 */
  id: string;
  /** 表示する件数。 */
  count: number;
  /** 単位を含む読み上げ用の件数。 */
  description: string;
  /** 濃い色の選択面に重ねるか。 */
  inverted?: boolean;
  /** 狭い場所向けに左右の余白を詰めるか。 */
  compact?: boolean;
};

/** 選択肢に件数を添えるバッジ。 */
export const CountBadge = ({
  id,
  count,
  description,
  inverted = false,
  compact = false,
}: CountBadgeProps): ReactNode => (
  <>
    <span aria-hidden="true" className={badge({ selected: inverted, compact })}>
      {count}
    </span>
    <span id={id} className="sr-only">
      {description}
    </span>
  </>
);
