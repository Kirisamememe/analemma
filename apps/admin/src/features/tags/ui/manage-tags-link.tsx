import type { ReactNode } from "react";

import { Center, HStack } from "@analemma/ui/layout";
import { Icon } from "@analemma/ui/primitives/graphics";
import { Link } from "@analemma/ui/primitives/navigation";

/** タグ管理画面へのリンクに渡す値。 */
type Props = {
  /** タグ管理画面の行き先。 */
  href: string;
  /** リンクの名前。 */
  label: string;
};

/** 狭い画面ではアイコンで表示するタグ管理画面の入口。 */
export const ManageTagsLink = ({ href, label }: Props): ReactNode => (
  <Link aria-label={label} href={href} variant="block">
    <Center
      aria-hidden
      as="span"
      className={[
        "aspect-square h-control rounded-control",
        "bg-surface shadow-control edge-outer",
        "group-is-hovered:state-hover @sm:hidden",
      ]}
    >
      <Icon name="tags" />
    </Center>
    <HStack
      aria-hidden
      as="span"
      className="hidden group-is-hovered:underline @sm:inline-flex"
      gap={1}
      inline
      justify="center"
      wrap={false}
    >
      <Icon name="tags" />
      <span>{label}</span>
      <Icon name="chevron-right" size="sm" />
    </HStack>
  </Link>
);
