import type { ReactNode } from "react";

import { Button } from "@analemma/ui/primitives/button";
import { Icon } from "@analemma/ui/primitives/graphics";
import { Tooltip } from "@analemma/ui/primitives/overlays";

/** ソースエディタを開く操作に渡す値。 */
type Props = {
  /** ソースエディタを開いているか。 */
  isOpen: boolean;
  /** ソースエディタを開くか閉じるかを切り替える。 */
  onToggle: () => void;
  /** 操作の名前と、押すと起きることの説明。 */
  labels: Readonly<Record<"source" | "show" | "hide", string>>;
};

/** ソースエディタを開くか閉じるかを切り替えるボタン。 */
export const SourceToggle = ({
  isOpen,
  onToggle,
  labels,
}: Props): ReactNode => (
  <Tooltip label={isOpen ? labels.hide : labels.show}>
    <Button
      aria-label={labels.source}
      aria-pressed={isOpen}
      className="aspect-square px-0 @md:aspect-auto @md:px-3"
      size="sm"
      tone={isOpen ? "muted" : "quiet"}
      onPress={onToggle}
    >
      <Icon name="file-code-corner" />
      <span className="hidden @md:inline">{labels.source}</span>
    </Button>
  </Tooltip>
);
