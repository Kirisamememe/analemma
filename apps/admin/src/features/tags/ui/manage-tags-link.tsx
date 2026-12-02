import type { ReactNode } from "react";

import { Icon } from "@analemma/ui/primitives/graphics";
import { Link } from "@analemma/ui/primitives/navigation";
import { tv } from "@analemma/ui/tv";

const face = tv({
  base: [
    "inline-flex items-center justify-center gap-1",
    "max-md:aspect-square max-md:h-control max-md:rounded-control",
    "max-md:bg-surface max-md:shadow-control max-md:edge-outer",
    "max-md:group-is-hovered:state-hover md:group-is-hovered:underline",
  ],
});

/** タグ管理画面へのリンクに渡す値。 */
type Props = {
  /** タグ管理画面の行き先。 */
  href: string;
  /** リンクの名前。 */
  label: string;
};

/** 狭い画面ではアイコンで表示するタグ管理画面の入口。 */
export const ManageTagsLink = ({ href, label }: Props): ReactNode => (
  <Link href={href} variant="block">
    <span className={face()}>
      <Icon name="tags" />
      <span className="max-md:sr-only">{label}</span>
      <span className="hidden md:inline-flex">
        <Icon name="chevron-right" size="sm" />
      </span>
    </span>
  </Link>
);
