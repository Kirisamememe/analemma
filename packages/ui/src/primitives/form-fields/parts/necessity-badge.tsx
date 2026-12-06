import type { ReactNode } from "react";

import { type ClassName, merge } from "@analemma/ui/merge";
import { Badge } from "@analemma/ui/primitives/badge";

/** 入力が要るかを示すラベルに渡す値。 */
type NecessityBadgeProps = {
  /** 入力が要るか、任意か。 */
  necessity: "required" | "optional";
  /** 「必須」を読み上げに含めるか。 */
  isSpoken?: boolean | undefined;
  /** ラベルの文言。 */
  children: string;
  /** 外から足すクラス名。 */
  className?: ClassName | undefined;
};

/** 入力が要るか、任意かを示すラベル。 */
export const NecessityBadge = ({
  necessity,
  isSpoken = false,
  children,
  className,
}: NecessityBadgeProps): ReactNode => {
  const isHidden = necessity === "optional" || !isSpoken;

  return (
    <span
      aria-hidden={isHidden ? "true" : undefined}
      className={merge("flex shrink-0", className)}
    >
      <Badge
        tone={necessity === "required" ? "danger" : "neutral"}
        variant="soft"
      >
        {children}
      </Badge>
    </span>
  );
};
