import type { ReactNode } from "react";

import { Cluster } from "@analemma/ui/layout/cluster";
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
  <Link href={href} variant="block">
    <Cluster
      as="span"
      gap={1}
      inline
      justify="center"
      wrap={false}
      className={[
        "max-md:aspect-square max-md:h-control max-md:rounded-control",
        "max-md:bg-surface max-md:shadow-control max-md:edge-outer",
        "max-md:group-is-hovered:state-hover md:group-is-hovered:underline",
      ]}
    >
      <Icon name="tags" />
      <span className="max-md:sr-only">{label}</span>
      <Cluster as="span" className="max-md:hidden" gap={0} inline wrap={false}>
        <Icon name="chevron-right" size="sm" />
      </Cluster>
    </Cluster>
  </Link>
);
