import type { ReactNode } from "react";

import { merge } from "@analemma/ui/merge";
import { Pressable } from "@analemma/ui/primitives/button";
import { Icon, type IconName } from "@analemma/ui/primitives/graphics";

/** 行の右の操作に渡す値。 */
type Props = {
  /** 操作のアクセシブルな名前。 */
  label: string;
  /** 操作のアイコン。 */
  icon: IconName;
  /** 終わったことを示すか。 */
  isDone?: boolean;
  /** 押せないか。 */
  isDisabled?: boolean;
  /** 押したときに呼ぶ関数。 */
  onPress: () => void;
};

/** 行の右の端に、縦の線で分けて置く 36px の正方形の操作。 */
export const SplitAction = ({
  label,
  icon,
  isDone = false,
  isDisabled = false,
  onPress,
}: Props): ReactNode => (
  <Pressable
    aria-label={label}
    className={[
      "relative inline-grid w-9 shrink-0 place-items-center",
      "transition scroll-focus-inset is-hovered:state-hover is-disabled:state-disabled",
      "after:pointer-events-none after:absolute after:inset-x-0 after:top-px after:bottom-0 after:border-s",
      "group-last:after:bottom-px",
      merge(isDone ? "text-success" : "text-fg-muted is-hovered:text-fg"),
    ]}
    isDisabled={isDisabled}
    onPress={onPress}
  >
    <Icon name={icon} size="sm" />
  </Pressable>
);
