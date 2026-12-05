import type { ReactNode } from "react";

import { Button } from "@analemma/ui/primitives/button";
import { Icon, type IconName } from "@analemma/ui/primitives/graphics";

type FilterActionProps = {
  /** 文言の前に添えるアイコン。 */
  icon: IconName;
  /** 押したときに呼ぶ関数。 */
  onPress: () => void;
  /** 押せないか。 */
  isDisabled?: boolean;
  /** 文言。 */
  children: string;
};

/** 絞り込みの Popover の中で、選択肢の行とそろえて置く操作。 */
export const FilterAction = ({
  icon,
  onPress,
  isDisabled = false,
  children,
}: FilterActionProps): ReactNode => (
  <Button
    tone="option"
    size="item"
    rounded="xs"
    isDisabled={isDisabled}
    onPress={onPress}
  >
    <span
      aria-hidden="true"
      className="flex h-5 shrink-0 items-center text-fg-muted"
    >
      <Icon name={icon} />
    </span>
    <span className="min-w-0 grow wrap-anywhere">{children}</span>
  </Button>
);
