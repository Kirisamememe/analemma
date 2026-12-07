import type { ReactNode } from "react";

import { Text } from "@analemma/ui/typography";

/** 画像の上に重ねるラベルに渡す値。 */
type Props = {
  /** ラベルの文言。 */
  children: ReactNode;
};

/** 画像の上に重ねる、暗い面に白い文字のラベル。 */
export const MediaLabel = ({ children }: Props): ReactNode => (
  <Text
    as="span"
    className="max-w-full rounded-control bg-scrim/80 px-2 py-0.5 text-on-media"
    truncate
    variant="caption"
  >
    {children}
  </Text>
);
