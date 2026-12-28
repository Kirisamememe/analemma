import type { ReactNode } from "react";

import { tv } from "@analemma/ui/tv";
import { Text } from "@analemma/ui/typography";

const token = tv({
  variants: {
    kind: {
      key: "text-info",
      text: "text-success",
      literal: "text-warning",
      mark: "text-fg-muted",
    },
  },
});

/** JSON の表示に渡す値。 */
type Props = {
  /** 上から並べる行。 */
  lines: readonly {
    /** 並べた中での位置。 */
    readonly position: number;
    /** 字下げの深さ。 */
    readonly depth: number;
    /** 色を分ける部分。 */
    readonly tokens: readonly {
      /** 部分の種類。 */
      readonly kind: "key" | "text" | "literal" | "mark";
      /** 文字。 */
      readonly text: string;
    }[];
  }[];
};

/** JSON を色分けし、入りきらない行を「…」で省略して見せる。 */
export const JsonView = ({ lines }: Props): ReactNode => (
  <Text as="div" className="px-3 py-2 font-mono" variant="caption">
    {lines.map(({ position, depth, tokens }) => (
      <code className="block truncate whitespace-pre" key={position}>
        {"  ".repeat(depth)}
        {tokens.map(({ kind, text }) => (
          <span className={token({ kind })} key={kind + text}>
            {text}
          </span>
        ))}
      </code>
    ))}
  </Text>
);
