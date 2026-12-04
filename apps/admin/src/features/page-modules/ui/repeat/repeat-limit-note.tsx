import type { ReactNode } from "react";

import { Text } from "@analemma/ui/layout";

import { nestGeometry } from "../nest-geometry";

type RepeatLimitNoteProps = {
  /** 追加上限の補足。 */
  children?: string | undefined;
};

/** repeat の追加上限を知らせる領域。 */
export const RepeatLimitNote = ({
  children,
}: RepeatLimitNoteProps): ReactNode => (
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
