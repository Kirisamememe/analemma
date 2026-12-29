import type { ReactNode } from "react";

import { tv } from "@analemma/ui/tv";
import { Text } from "@analemma/ui/typography";

import type { JsonLine } from "./logic/json-lines";

const token = tv({
  variants: {
    kind: {
      key: "json-key",
      text: "json-text",
      literal: "json-literal",
      mark: "json-mark",
      note: "text-fg-muted",
    },
  },
});

/** JSON の表示に渡す値。 */
type Props = {
  /** 上から並べる行。 */
  lines: readonly JsonLine[];
};

/** JSON を色分けし、入りきらない行を「…」で省略して見せる。 */
export const JsonView = ({ lines }: Props): ReactNode => (
  <Text as="div" className="px-4 py-3 font-mono" variant="caption">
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
