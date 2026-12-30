import type { ReactNode } from "react";

import { Button } from "@analemma/ui/primitives/button";
import { Tooltip } from "@analemma/ui/primitives/overlays";

/** ソースの折り返しの切り替えに渡す値。 */
type Props = {
  /** ソースを折り返しているか。 */
  isWrapping: boolean;
  /** 折り返すかを切り替える。 */
  onToggle: () => void;
  /** 操作の名前(折り返す)と、折り返しているときに押すと起きること(解除)。 */
  labels: Readonly<Record<"wrap" | "unwrap", string>>;
};

/** ソースエディタの長い行を折り返すかを切り替える。 */
export const SourceWrapToggle = ({
  isWrapping,
  onToggle,
  labels,
}: Props): ReactNode => (
  <Tooltip label={isWrapping ? labels.unwrap : labels.wrap}>
    <Button
      aria-label={labels.wrap}
      aria-pressed={isWrapping}
      icon={isWrapping ? "text-wrap" : "move-horizontal"}
      size="sm"
      tone="quiet"
      onPress={onToggle}
    />
  </Tooltip>
);
