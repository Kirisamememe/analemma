import type { ReactNode } from "react";

import { VStack } from "@analemma/ui/layout";
import { Text } from "@analemma/ui/typography";

/** 確認の1つのフィールドに渡す値。 */
type Props = {
  /** 外側のまとまりから並べたフィールドの名前。 */
  title: string;
  /** 前後の違い。 */
  children: ReactNode;
};

/** フィールドの名前の下に、前後の違いを置くまとまり。 */
export const ReviewSection = ({ title, children }: Props): ReactNode => (
  <VStack as="section" gap={2}>
    <h3>
      <Text as="span" variant="label">
        {title}
      </Text>
    </h3>
    {children}
  </VStack>
);
