import type { ReactNode } from "react";

import { HStack } from "@analemma/ui/layout";
import { Text } from "@analemma/ui/typography";

/** 種類の行に渡す値。 */
type Props = {
  /** 行の名前。 */
  label: string;
  /** 種類の名前。 */
  kind: string;
  /** 種類の名前の右に置く操作。 */
  children?: ReactNode;
};

/** 画面の見出しの下に添える、ページモジュールの種類。 */
export const KindLine = ({ label, kind, children }: Props): ReactNode => (
  <HStack align="baseline" gap={3}>
    <HStack align="baseline" gap={1.5}>
      <Text as="span" tone="muted">
        {label}
      </Text>
      <Text as="span">{kind}</Text>
    </HStack>
    {children}
  </HStack>
);
