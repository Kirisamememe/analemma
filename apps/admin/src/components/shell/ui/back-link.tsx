import type { ReactNode, Ref } from "react";

import { Icon } from "@analemma/ui/primitives/graphics";
import { Link, type LinkProps } from "@analemma/ui/primitives/navigation";
import { Text } from "@analemma/ui/typography";

/** `BackLink` に渡す値。 */
type Props = {
  /** 戻り先の行き先。 */
  href?: string | undefined;
  /** 通常のクリックで、行き先を開く代わりにする移動。 */
  navigation?: LinkProps["navigation"];
  /** リンクの文言。 */
  children: ReactNode;
  /** リンクの要素。 */
  ref?: Ref<HTMLAnchorElement> | undefined;
};

/** 前の画面へ戻るリンク。 */
export const BackLink = ({
  href = "",
  navigation,
  children,
  ref,
}: Props): ReactNode => (
  <Text variant="caption">
    <Link
      className="inline-flex items-center gap-1 text-fg-muted transition is-hovered:text-fg"
      href={href}
      navigation={navigation}
      ref={ref}
      variant="none"
    >
      <span className="-ml-1 inline-flex">
        <Icon name="chevron-left" />
      </span>
      {children}
    </Link>
  </Text>
);
