import type { ReactNode } from "react";

import { VStack } from "@analemma/ui/layout";

import { SideNavGroup, type SideNavGroupProps } from "./side-nav-group";

/** ナビの中身に渡す値。 */
export type SideNavContentProps = {
  /** ナビの名前。 */
  label: string;
  /** ナビのリンクのまとまり。 */
  groups: readonly Omit<SideNavGroupProps, "onPress">[];
  /** 下の段に、縦に並べる操作。 */
  footer: ReactNode;
  /** リンクを押したときに呼ぶ関数。 */
  onPress?: (() => void) | undefined;
};

/** ナビのリンクのまとまりと、下の段の操作。 */
export const SideNavContent = ({
  label,
  groups,
  footer,
  onPress,
}: SideNavContentProps): ReactNode => (
  <>
    <VStack as="nav" aria-label={label} className="px-3 pt-1 pb-3" gap={4}>
      {groups.map(({ heading, items }) => (
        <SideNavGroup
          heading={heading}
          items={items}
          key={items[0]?.href ?? heading}
          onPress={onPress}
        />
      ))}
    </VStack>
    <VStack className="mt-auto p-3" gap={0.5}>
      {footer}
    </VStack>
  </>
);
