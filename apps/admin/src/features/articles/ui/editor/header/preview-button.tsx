import type { ReactNode } from "react";

import { Button } from "@analemma/ui/primitives/button";
import { Icon } from "@analemma/ui/primitives/graphics";

/** プレビューを開くボタンに渡す値。 */
type Props = {
  /** ボタンの名前。 */
  label: string;
  /** 押したときに行う操作。 */
  onPress: () => void;
};

/** プレビューを開くボタン(狭い幅ではアイコンだけにする)。 */
export const PreviewButton = ({ label, onPress }: Props): ReactNode => (
  <Button
    aria-label={label}
    className="aspect-square px-0 @sm:aspect-auto @sm:px-3"
    size="sm"
    onPress={onPress}
  >
    <Icon className="@sm:hidden" name="eye" />
    <span className="hidden @sm:inline">{label}</span>
  </Button>
);
