import type { ReactNode } from "react";

import { Text } from "@analemma/ui/layout";
import { tv } from "@analemma/ui/tv";

import { NEST_GEOMETRY } from "../nest-geometry";

const note = tv({
  base: ["block pt-1", NEST_GEOMETRY.itemInset],
});

type RepeatLimitNoteProps = {
  /** 上限に達したときに表示し、読み上げにも知らせる補足。 */
  children?: string | undefined;
};

/** repeat の追加ボタンの下に常駐させ、上限に達したときだけ文言を出す領域。 */
export const RepeatLimitNote = ({
  children,
}: RepeatLimitNoteProps): ReactNode => (
  <output className="block">
    {children !== undefined && (
      <span className={note()}>
        <Text as="span" tone="muted" variant="caption">
          {children}
        </Text>
      </span>
    )}
  </output>
);
