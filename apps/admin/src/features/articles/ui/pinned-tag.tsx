import type { ReactNode } from "react";

import { Cluster } from "@analemma/ui/layout";
import { Icon } from "@analemma/ui/primitives/graphics";
import { Text } from "@analemma/ui/typography";

type Props = {
  /** 固定タグの名前。 */
  name: string;
};

/** 記事に付けた、固定タグの名前。 */
export const PinnedTag = ({ name }: Props): ReactNode => (
  <Cluster
    as="span"
    className="max-w-full rounded-xs bg-surface-muted px-1.5 text-fg-muted"
    gap={1}
    inline
    wrap={false}
  >
    <Icon name="pin" size="xs" />
    <Text as="span" truncate variant="caption">
      {name}
    </Text>
  </Cluster>
);
