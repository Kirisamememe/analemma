import type { ReactNode } from "react";

import { Text } from "@analemma/ui/typography";

type Props = {
  /** 知らせる一文。 */
  children: string;
};

/** 絞り込みの条件のボタンの隣で、読み上げにも知らせる一文。 */
export const ConditionsMessage = ({ children }: Props): ReactNode => (
  <Text as="output" tone="muted" truncate variant="caption">
    {children}
  </Text>
);
