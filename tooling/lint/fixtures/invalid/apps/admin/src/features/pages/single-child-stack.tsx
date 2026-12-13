import type { ReactNode } from "react";

import { HStack, VStack } from "@analemma/ui/layout";
import { Text } from "@analemma/ui/typography";

type Props = {
  /** 1つ目の文言。 */
  first: string;
};

/** 単一の静的な子を持つ VStack・HStack。 */
export const SingleChildStack = ({ first }: Props): ReactNode => (
  <VStack>
    <HStack>
      <Text>{first}</Text>
    </HStack>
  </VStack>
);
