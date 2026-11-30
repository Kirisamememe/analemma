import type { ReactNode } from "react";

import { tv } from "@analemma/ui/tv";
import { typography } from "@analemma/ui/typography";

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
  count: number | undefined;
  /** 件数の増減に備えて幅を取る最大値。 */
  maximum?: number | undefined;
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
  maximum,
  inverted = false,
  compact = false,
}: CountBadgeProps): ReactNode => (
  <>
    <span aria-hidden="true" className={badge({ selected: inverted, compact })}>
      {maximum === undefined ? (
        (count ?? "–")
      ) : (
        <span className="inline-grid justify-items-center">
          <span className="invisible col-start-1 row-start-1">{maximum}</span>
          <span className="col-start-1 row-start-1">{count ?? "–"}</span>
        </span>
      )}
    </span>
    <span id={id} className="sr-only">
      {description}
    </span>
  </>
);
