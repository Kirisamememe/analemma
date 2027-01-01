import type { ReactNode } from "react";

import { Grid, HStack, VStack, ZStack } from "@analemma/ui/layout";
import { Text } from "@analemma/ui/typography";

type Props = {
  /** 1つ目の文言。 */
  first: string;
};

/** 単一の静的な子を持つ VStack・HStack・Grid・ZStack。 */
export const SingleChildStack = ({ first }: Props): ReactNode => (
  <VStack>
    <HStack>
      <Grid>
        <ZStack>
          <Text>{first}</Text>
        </ZStack>
      </Grid>
    </HStack>
  </VStack>
);
