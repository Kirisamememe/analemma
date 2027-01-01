import type { ReactNode } from "react";

import { Center } from "@analemma/ui/layout";
import { Button } from "@analemma/ui/primitives/button";
import { Icon, type IconName } from "@analemma/ui/primitives/graphics";
import { Text } from "@analemma/ui/typography";

type Props = {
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
}: Props): ReactNode => (
  <Button
    className="h-auto min-h-9 w-full justify-items-stretch px-2 text-start"
    isDisabled={isDisabled}
    onPress={onPress}
    rounded="xs"
    shrink
    tone="quiet"
  >
    <Center as="span" className="h-5 shrink-0 self-start text-fg-muted">
      <Icon name={icon} />
    </Center>
    <Text as="span" className="grow">
      {children}
    </Text>
  </Button>
);
