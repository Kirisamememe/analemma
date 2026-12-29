import type { ReactNode } from "react";

import { HStack, VStack } from "@analemma/ui/layout";
import { Text } from "@analemma/ui/typography";

/** 情報の行の並びに渡す値。 */
type Props = {
  /** 上から並べる行。 */
  rows: readonly {
    /** 行の名前。 */
    readonly label: string;
    /** 行の値。 */
    readonly value: ReactNode;
  }[];
};

/** 名前を左、値を右に置く情報の行。 */
export const PanelRows = ({ rows }: Props): ReactNode => (
  <VStack as="dl" className="px-4 py-3" gap={2}>
    {rows.map(({ label, value }) => (
      <HStack
        align="baseline"
        gap={4}
        justify="between"
        key={label}
        wrap={false}
      >
        <dt className="shrink-0">
          <Text as="div" tone="muted">
            {label}
          </Text>
        </dt>
        <dd className="text-end">
          <Text as="div">{value}</Text>
        </dd>
      </HStack>
    ))}
  </VStack>
);
