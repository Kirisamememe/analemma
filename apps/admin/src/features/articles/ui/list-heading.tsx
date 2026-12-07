import type { ReactNode } from "react";

import { Cluster } from "@analemma/ui/layout";
import { Heading, Text } from "@analemma/ui/typography";

type Props = {
  /** 見出しの ID(まとまりの名前として参照する)。 */
  id: string;
  /** 見出しの文言。 */
  title: string;
  /** 年を出す見出しか(数字の字体で大きく出す)。 */
  year: boolean;
  /** 見出しに添える件数。 */
  count: string;
  /** 右端に添える補足(並び順など)。 */
  aside?: string | undefined;
};

/** 記事のまとまりの見出しと件数。 */
export const ListHeading = ({
  id,
  title,
  year,
  count,
  aside,
}: Props): ReactNode => (
  <Cluster align="baseline" gapX={2} gapY={1}>
    <Heading
      id={id}
      level={2}
      numeric={year}
      variant={year ? "page" : "section"}
    >
      {title}
    </Heading>
    <Text as="span" className="tabular-nums" tone="muted" variant="caption">
      {count}
    </Text>
    {aside !== undefined && (
      <Text as="span" className="ms-auto" tone="muted" variant="caption">
        {aside}
      </Text>
    )}
  </Cluster>
);
