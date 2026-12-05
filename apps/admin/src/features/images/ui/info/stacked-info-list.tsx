import type { ReactNode } from "react";

import { Stack, Text } from "@analemma/ui/layout";

import type { InfoItem } from "./info-item";

/** 名前の下に値を置く情報の一覧に渡す値。 */
type StackedInfoListProps = {
  /** 並べる情報。 */
  items: readonly InfoItem[];
};

/** 説明や alt のような長い値を、名前の下に置いて並べる一覧。 */
export const StackedInfoList = ({ items }: StackedInfoListProps): ReactNode => (
  <Stack as="dl" gap={4}>
    {items.map(({ label, value }) => (
      <Stack gap={1} key={label}>
        <dt>
          <Text as="span" tone="muted" variant="caption">
            {label}
          </Text>
        </dt>
        <dd>
          <Text as="span" className="whitespace-pre-line" variant="body-long">
            {value}
          </Text>
        </dd>
      </Stack>
    ))}
  </Stack>
);
