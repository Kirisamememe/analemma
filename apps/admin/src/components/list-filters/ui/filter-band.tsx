import type { ReactNode } from "react";

import { VStack } from "@analemma/ui/layout";

type Props = {
  /** タグの列、条件の行、読み込めなかったことの知らせ。 */
  children: ReactNode;
};

/** 一覧の上で、絞り込みの操作を縦に並べる帯。 */
export const FilterBand = ({ children }: Props): ReactNode => (
  <VStack gap={2}>{children}</VStack>
);
