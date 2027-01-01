import type { ReactNode } from "react";

import { VStack } from "@analemma/ui/layout";
import { merge } from "@analemma/ui/merge";
import { Text } from "@analemma/ui/typography";

type Props = {
  /** セクションの上に出す見出し(読み上げでは、中の操作の名前が伝える)。 */
  heading?: string | undefined;
  /** 前のセクションとの間に線を引くか。 */
  separated?: boolean;
  /** セクションの中の操作。 */
  children: ReactNode;
};

/** 絞り込みの Popover の中を、見出しの付いたセクションに分ける。 */
export const FilterSection = ({
  heading,
  separated = false,
  children,
}: Props): ReactNode => (
  <VStack className={merge("p-1", separated && "border-t")} gap={1}>
    {heading !== undefined && (
      <Text aria-hidden className="px-2 pt-1" tone="muted" variant="caption">
        {heading}
      </Text>
    )}
    {children}
  </VStack>
);
