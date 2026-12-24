import type { ReactNode } from "react";

import { merge } from "@analemma/ui/merge";
import { VisuallyHidden } from "@analemma/ui/primitives/visually-hidden";
import { Text } from "@analemma/ui/typography";

type Props = {
  /** 読み上げの説明からバッジを参照する ID。 */
  id: string;
  /** 表示する件数。 */
  count: number;
  /** 単位を含む読み上げ用の件数。 */
  description: string;
  /** 選んでいる項目の件数か。 */
  selected?: boolean;
};

/** 選択肢に件数を添えるバッジ。 */
export const CountBadge = ({
  id,
  count,
  description,
  selected = false,
}: Props): ReactNode => (
  <>
    <Text
      aria-hidden
      as="span"
      className={merge(
        "inline-flex min-w-5 items-center justify-center rounded-full px-1.5",
        "tabular-nums",
        selected
          ? "bg-accent-strong text-on-accent-strong"
          : "bg-current/15 group-is-hovered:bg-transparent", // hover の塗りと重ねると、件数が読みにくい
      )}
      tone={selected ? "default" : "muted"}
      variant="count"
    >
      {count}
    </Text>
    <VisuallyHidden id={id}>{description}</VisuallyHidden>
  </>
);
