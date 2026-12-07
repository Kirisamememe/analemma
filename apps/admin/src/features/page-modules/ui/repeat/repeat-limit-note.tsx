import type { ReactNode } from "react";

import { Text } from "@analemma/ui/typography";

import { nestGeometry } from "../nest-geometry";

type Props = {
  /** 追加上限の補足。 */
  children?: string | undefined;
};

/** repeat の追加上限を知らせる領域。 */
export const RepeatLimitNote = ({ children }: Props): ReactNode => (
  <output className="block">
    {children !== undefined && (
      <span className={nestGeometry.itemInset({ className: "block pt-1" })}>
        <Text as="span" tone="muted" variant="caption">
          {children}
        </Text>
      </span>
    )}
  </output>
);
