import { type ReactNode, type Ref, use } from "react";

import { HStack, ZStack } from "@analemma/ui/layout";
import { merge } from "@analemma/ui/merge";
import { Icon } from "@analemma/ui/primitives/graphics";
import { Link } from "@analemma/ui/primitives/navigation";
import { Text } from "@analemma/ui/typography";

import { PageBarContext } from "./page-bar-context";

/** 上部のバーの戻るリンクに渡す値。 */
type Props = {
  /** 戻り先の URL。 */
  href?: string | undefined;
  /** リンクの文言。 */
  children: string;
  /** リンクの要素。 */
  ref?: Ref<HTMLAnchorElement> | undefined;
};

/** 上部のバーに置き、画面の見出しが隠れると文言が画面の名前に替わる、前の画面へ戻るリンク。 */
export const BarBackLink = ({ href = "", children, ref }: Props): ReactNode => {
  const { isHeadingPast, setTitleSlot } = use(PageBarContext);

  return (
    <Link
      aria-label={children} // 画面の名前に替わっても、行き先を名前にする
      className="text-fg-muted transition is-hovered:text-fg"
      href={href}
      ref={ref}
      shrink
      variant="none"
    >
      <HStack as="span" gap={1} wrap={false}>
        <span className="-ml-1 inline-flex">
          <Icon name="chevron-left" />
        </span>
        <ZStack as="span" className="items-center">
          <Text
            as="span"
            className={merge(
              "transition",
              isHeadingPast && "-translate-y-1 opacity-0",
            )}
            truncate
            variant="caption"
          >
            {children}
          </Text>
          <ZStack as="span" className="pointer-events-none" ref={setTitleSlot}>
            {null}
          </ZStack>
        </ZStack>
      </HStack>
    </Link>
  );
};
