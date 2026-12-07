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
  /** 濃い色の選択面に重ねるか。 */
  inverted?: boolean;
};

/** 選択肢に件数を添えるバッジ。 */
export const CountBadge = ({
  id,
  count,
  description,
  inverted = false,
}: Props): ReactNode => (
  <>
    <Text
      aria-hidden
      as="span"
      className={merge(
        "inline-flex min-w-5 items-center justify-center rounded-full px-1.5",
        "bg-current/15 tabular-nums",
        inverted && "text-on-primary/80",
      )}
      tone={inverted ? "default" : "muted"}
      variant="count"
    >
      {count}
    </Text>
    <VisuallyHidden id={id}>{description}</VisuallyHidden>
  </>
);
