import type { ReactNode } from "react";

import { Cluster, Stack, Text } from "@analemma/ui/layout";

import type { InfoItem } from "./info-item";

/** 名前と値を横に並べる情報の一覧に渡す値。 */
type ColumnInfoListProps = {
  /** 並べる情報。 */
  items: readonly InfoItem[];
};

/** 撮影情報のような短い値を、名前の列の横に並べる一覧。 */
export const ColumnInfoList = ({ items }: ColumnInfoListProps): ReactNode => (
  <Stack as="dl" gap={2}>
    {items.map(({ label, value }) => (
      <Cluster align="start" gap={4} key={label} wrap={false}>
        <dt className="w-28 shrink-0">
          <Text as="span" tone="muted">
            {label}
          </Text>
        </dt>
        <dd className="min-w-0">
          <Text as="span" className="whitespace-pre-line">
            {value}
          </Text>
        </dd>
      </Cluster>
    ))}
  </Stack>
);
