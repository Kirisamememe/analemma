import type { ReactNode } from "react";

import { Cluster, VStack } from "@analemma/ui/layout";
import { Heading, Text } from "@analemma/ui/typography";

/** 画面の見出しに渡す値。 */
type Props = {
  /** 画面の名前。 */
  title: ReactNode;
  /** 画面の補足。 */
  description?: string | undefined;
  /** 画面の全体に掛かる操作(ボタンなど)。 */
  actions?: ReactNode;
};

const isShown = (node: ReactNode): boolean =>
  node !== undefined && node !== null && typeof node !== "boolean";

/** 画面の名前と補足と操作を並べた、画面の見出し。 */
export const PageHeader = ({
  title,
  description,
  actions,
}: Props): ReactNode => (
  <Cluster align="start" gap={4} justify="between">
    <VStack gap={2}>
      <Heading level={1} variant="page-header">
        {title}
      </Heading>
      {description && <Text tone="muted">{description}</Text>}
    </VStack>
    {isShown(actions) && <Cluster gap={2}>{actions}</Cluster>}
  </Cluster>
);
