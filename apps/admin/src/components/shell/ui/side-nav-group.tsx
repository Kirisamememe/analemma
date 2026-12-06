import { type ReactNode, useId } from "react";

import { Stack } from "@analemma/ui/layout";
import { NavLink, type NavLinkProps } from "@analemma/ui/primitives/navigation";
import { typography } from "@analemma/ui/typography";

/** ナビのリンクの行き先と文言。 */
type SideNavItem = {
  /** アプリの中の行き先。 */
  readonly href: NavLinkProps["href"];
  /** リンクの文言。 */
  readonly label: string;
  /** リンクに添えるアイコン。 */
  readonly icon: NavLinkProps["icon"];
  /** 今いる画面へのリンクか。 */
  readonly isCurrent: boolean;
};

/** ナビのリンクのまとまりに渡す値。 */
export type SideNavGroupProps = {
  /** まとまりの見出し。 */
  readonly heading?: string | undefined;
  /** まとまりのリンク。 */
  readonly items: readonly SideNavItem[];
  /** リンクを押したときに呼ぶ関数。 */
  readonly onPress?: (() => void) | undefined;
};

/** ナビのリンクのまとまり。 */
export const SideNavGroup = ({
  heading,
  items,
  onPress,
}: SideNavGroupProps): ReactNode => {
  const headingId = useId();

  return (
    <Stack gap={2}>
      {heading !== undefined && (
        <p
          className={typography({
            role: "caption-bold",
            className: "px-3 text-fg-muted",
          })}
          id={headingId}
        >
          {heading}
        </p>
      )}
      <Stack
        aria-labelledby={heading === undefined ? undefined : headingId}
        as="ul"
        gap={0.5}
      >
        {items.map((item) => (
          <li key={item.href}>
            <NavLink
              href={item.href}
              icon={item.icon}
              isCurrent={item.isCurrent}
              onPress={onPress}
            >
              {item.label}
            </NavLink>
          </li>
        ))}
      </Stack>
    </Stack>
  );
};
