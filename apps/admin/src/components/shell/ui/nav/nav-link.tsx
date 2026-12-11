import type { ReactNode } from "react";

import { HStack } from "@analemma/ui/layout";
import { Icon, type IconName } from "@analemma/ui/primitives/graphics";
import { Link } from "@analemma/ui/primitives/navigation";
import { Text } from "@analemma/ui/typography";

import { navItem } from "./nav-item-style";

/** ナビのリンクに渡す値。 */
export type NavLinkProps = {
  /** 行き先。 */
  href: string;
  /** リンクの文言。 */
  children: ReactNode;
  /** リンクに添えるアイコン。 */
  icon: IconName;
  /** 今いる画面へのリンクか。 */
  isCurrent: boolean;
  /** 押したときに呼ぶ関数。 */
  onPress?: (() => void) | undefined;
};

/** ナビのリンク。 */
export const NavLink = ({
  href,
  children,
  icon,
  isCurrent,
  onPress,
}: NavLinkProps): ReactNode => (
  <Link
    aria-current={isCurrent ? "page" : false}
    className={navItem({ current: isCurrent })}
    href={href}
    {...(onPress === undefined ? {} : { onPress })}
    variant="block"
  >
    <HStack align="center" className="h-full" gap={2} wrap={false}>
      <Icon name={icon} />
      <Text as="span" truncate variant={isCurrent ? "label" : "body"}>
        {children}
      </Text>
    </HStack>
  </Link>
);
