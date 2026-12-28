import type { ReactNode } from "react";

import { Pressable } from "@analemma/ui/primitives/button";
import { Text } from "@analemma/ui/typography";

/** 種類を選び直すボタンに渡す値。 */
type Props = {
  /** 押したときに呼ぶ関数。 */
  onPress: () => void;
  /** ボタンの文言。 */
  children: string;
};

/** 種類の名前の横に置く、下線だけの小さなボタン。 */
export const ChooseAgainButton = ({ onPress, children }: Props): ReactNode => (
  <Pressable
    className={[
      "ms-3 rounded-xs text-fg-muted underline underline-offset-2",
      "transition is-hovered:text-fg",
    ]}
    onPress={onPress}
  >
    <Text as="span" variant="caption">
      {children}
    </Text>
  </Pressable>
);
