import type { ReactNode, Ref } from "react";

import { HStack } from "@analemma/ui/layout";
import { merge } from "@analemma/ui/merge";
import { Icon } from "@analemma/ui/primitives/graphics";
import { Link, type LinkProps } from "@analemma/ui/primitives/navigation";
import { Text } from "@analemma/ui/typography";

/** `BackLink` に渡す値。 */
type Props = {
  /** 戻り先の URL。 */
  href?: string | undefined;
  /** 通常のクリックで、行き先を開く代わりにする移動。 */
  navigation?: LinkProps["navigation"];
  /** 狭い幅では、アイコンだけにするか。 */
  collapsesLabel?: boolean;
  /** リンクの文言。 */
  children: string;
  /** リンクの要素。 */
  ref?: Ref<HTMLAnchorElement> | undefined;
};

/** 前の画面へ戻るリンク。 */
export const BackLink = ({
  href = "",
  navigation,
  collapsesLabel = false,
  children,
  ref,
}: Props): ReactNode => (
  <Link
    aria-label={children} // 文言を隠しても、行き先を名前にする
    className={merge(
      "text-fg-muted transition is-hovered:text-fg",
      collapsesLabel && "-ms-2 p-2 @sm:ms-0 @sm:p-0", // アイコンだけでも、押せる広さを残す
    )}
    href={href}
    navigation={navigation}
    ref={ref}
    variant="none"
  >
    <HStack as="span" gap={1} wrap={false}>
      <span className="-ml-1 inline-flex">
        <Icon name="chevron-left" />
      </span>
      <Text
        as="span"
        className={collapsesLabel ? "hidden @sm:inline" : undefined}
        variant="caption"
      >
        {children}
      </Text>
    </HStack>
  </Link>
);
