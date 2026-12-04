import type { ReactNode } from "react";

import { Text } from "@analemma/ui/layout";
import { tv } from "@analemma/ui/tv";

import { nestGeometry } from "../nest-geometry";

const note = tv({ base: "block pt-1" });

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
      <span className={nestGeometry.itemInset({ className: note() })}>
        <Text as="span" tone="muted" variant="caption">
          {children}
        </Text>
      </span>
    )}
  </output>
);
