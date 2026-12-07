import type { ReactNode } from "react";

import { HStack, VStack } from "@analemma/ui/layout";
import { Text } from "@analemma/ui/typography";

type Props = {
  /** 並べる項目。 */
  items: readonly string[];
  /** 条件で出すか。 */
  show: boolean;
  /** 外から受ける子。 */
  children: ReactNode;
};

/** 複数の子や動的な式を持つ VStack・HStack。 */
export const MultiChildStack = ({
  items,
  show,
  children,
}: Props): ReactNode => (
  <VStack>
    <HStack>
      {items.map((item) => (
        <Text key={item}>{item}</Text>
      ))}
    </HStack>
    <VStack>{children}</VStack>
    <HStack>{show && <Text>{items[0]}</Text>}</HStack>
  </VStack>
);
