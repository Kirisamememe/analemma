import type { ReactNode } from "react";

import { Button } from "@analemma/ui/primitives/button";
import type { IconName } from "@analemma/ui/primitives/graphics";
import { Tooltip } from "@analemma/ui/primitives/overlays";

/** 書式のツールバーのボタンに渡す値。 */
type Props = {
  /** ボタンのアイコン。 */
  icon: IconName;
  /** 操作の名前。 */
  label: string;
  /** 押せないか。 */
  isDisabled?: boolean;
  /** 押したときに行う操作。 */
  onPress: () => void;
};

/** 本文の書式を変える、アイコンだけのボタン。 */
export const FormatToolButton = ({
  icon,
  label,
  isDisabled = false,
  onPress,
}: Props): ReactNode => (
  <Tooltip label={label}>
    <Button
      aria-label={label}
      icon={icon}
      isDisabled={isDisabled}
      size="sm"
      tone="quiet"
      onPress={onPress}
    />
  </Tooltip>
);
