import { markdownSizes as sizes } from "@analemma/markdown-theme";

import { QUOTE_LINE } from "../../theme-values";
import type { BlockContext } from "./block-context";

const inset = (quotes: number, items: number): string =>
  `calc(${String(quotes)} * ${sizes.quoteIndent} + ${String(items)} * ${sizes.listIndent})`;

/** 入れ子の引用、表の記法、画像のキャプションの行に描く引用の線。 */
export const quoteStyle = (context: BlockContext): string | undefined => {
  const lines: string[] = [];

  for (const [index, level] of context.entries()) {
    if (level === "quote") {
      const left = inset(lines.length, index - lines.length);
      lines.push(
        `linear-gradient(${QUOTE_LINE}, ${QUOTE_LINE}) ${left} 0 / ${sizes.quoteLineWidth} 100% no-repeat`,
      );
    }
  }

  if (lines.length === 0) {
    return undefined;
  }

  const padding = inset(lines.length, context.length - lines.length);

  return `--mde-quote-lines: ${lines.join(", ")}; --mde-block-inset: ${padding}; --mde-block-quotes: ${String(lines.length)}`;
};
