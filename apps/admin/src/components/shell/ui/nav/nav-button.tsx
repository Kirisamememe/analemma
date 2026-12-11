import type { ReactNode } from "react";

import { HStack } from "@analemma/ui/layout";
import { ButtonBase, type PendingState } from "@analemma/ui/primitives/button";
import { Icon, type IconName, Spinner } from "@analemma/ui/primitives/graphics";
import { Text } from "@analemma/ui/typography";

import { navItem } from "./nav-item-style";

/** ナビのボタンに渡す値。 */
type Props = PendingState & {
  /** ボタンの文言。 */
  children: ReactNode;
  /** ボタンに添えるアイコン。 */
  icon: IconName;
  /** 押したときに呼ぶ関数。 */
  onPress?: () => void;
};

/** ナビに置く操作のボタン。 */
export const NavButton = ({
  children,
  icon,
  isPending = false,
  pendingLabel,
  onPress,
}: Props): ReactNode => {
  const shownPendingLabel = isPending ? pendingLabel : undefined;

  return (
    <ButtonBase
      className={navItem({ className: "is-pending:cursor-wait" })}
      isPending={isPending}
      {...(onPress === undefined ? {} : { onPress })}
    >
      <HStack align="center" className="h-full" gap={2} wrap={false}>
        <Icon name={icon} />
        <Text as="span" truncate variant="body">
          {children}
        </Text>
        {shownPendingLabel !== undefined && (
          <Spinner className="ml-auto shrink-0" label={shownPendingLabel} />
        )}
      </HStack>
    </ButtonBase>
  );
};
