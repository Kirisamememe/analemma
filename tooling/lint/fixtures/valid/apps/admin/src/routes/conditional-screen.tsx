import type { ReactNode } from "react";

import { VStack } from "@analemma/ui/layout";
import { Text } from "@analemma/ui/typography";

type Props = {
  /** 見出し。 */
  title: string;
  /** 本文。 */
  body: string;
  /** 1行に切り詰めるか。 */
  short: boolean;
};

/** その場の条件とテンプレートリテラルで、画面のコードの className を選ぶ。 */
export const ConditionalScreen = ({ title, body, short }: Props): ReactNode => (
  <VStack>
    <Text className={short ? "truncate" : "shrink-0"}>{title}</Text>
    <Text className={`grow ${short ? "truncate" : ""}`}>{body}</Text>
  </VStack>
);
