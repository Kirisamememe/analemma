import type { ReactNode } from "react";

import { merge } from "@analemma/ui/merge";
import { Button } from "@analemma/ui/primitives/button";

/** コピーのボタンに渡す値。 */
type Props = {
  /** アクセシブルな名前。 */
  label: string;
  /** コピーできたことを示すか。 */
  isCopied: boolean;
  /** 押せないか。 */
  isDisabled: boolean;
  /** 押したときに呼ぶ関数。 */
  onCopy: () => void;
};

/** カードの見出しの右に置き、コピーできたら緑のチェックに替わるボタン。 */
export const CopyButton = ({
  label,
  isCopied,
  isDisabled,
  onCopy,
}: Props): ReactNode => (
  <Button
    aria-label={label}
    className={merge(
      isCopied ? "text-success" : "text-fg-muted is-hovered:text-fg",
    )}
    icon={isCopied ? "check" : "copy"}
    isDisabled={isDisabled}
    onPress={onCopy}
    size="sm"
    tone="quiet"
  />
);
