import type { ReactNode } from "react";

import { HStack, VStack } from "@analemma/ui/layout";

type Props = {
  /** 見出しの行に並べる、一覧の名前と操作。 */
  heading: ReactNode;
  /** 見出しの下に並べる記事か、その代わりの知らせ。 */
  children: ReactNode;
};

/** 公開サイトに渡す記事の一覧を囲む枠。 */
export const CollectionCard = ({ heading, children }: Props): ReactNode => (
  <VStack className="rounded-control border bg-surface shadow-control" gap={0}>
    <HStack
      className="min-h-12 separator-b py-1.5 ps-3 pe-2"
      gap={2}
      wrap={false}
    >
      {heading}
    </HStack>
    {children}
  </VStack>
);
