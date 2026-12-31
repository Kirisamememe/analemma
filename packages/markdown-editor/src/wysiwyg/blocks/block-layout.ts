import { markdownSizes as sizes } from "@analemma/markdown-theme";

import { QUOTE_LINE } from "../../theme-values";
import type { BlockContext } from "./block-context";

/** 行の左端から数えた引用と箇条書きの段数。 */
type Offset = {
  /** 引用の段数。 */
  readonly quotes: number;
  /** 箇条書きの段数。 */
  readonly items: number;
};

/** 行頭に描く箇条書きの記号と位置。 */
type Marker = {
  /** 記号か、表示する番号。 */
  readonly value: "bullet" | number;
  /** 記号の左端。 */
  readonly offset: Offset;
};

/** 外側から順に引用の線と記号を置き、本文の始まる位置を求める。 */
export const blockLayout = (context: BlockContext) => {
  const lines: Offset[] = [];
  const markers: Marker[] = [];
  let items = 0;

  for (const level of context) {
    const offset = { quotes: lines.length, items };

    if (level === "quote") {
      lines.push(offset);
    } else {
      if (level !== "indent") {
        markers.push({ value: level, offset });
      }

      items += 1;
    }
  }

  return { inset: { quotes: lines.length, items }, lines, markers };
};

/** 引用と箇条書きの段数を、本文の余白の単位で表す。 */
export const offsetCss = ({ quotes, items }: Offset): string =>
  `calc(${String(quotes)} * ${sizes.quoteIndent} + ${String(items)} * ${sizes.listIndent})`;

/** 本文の行と、描いた widget に共通の字下げと引用の線。 */
export const blockStyle = (context: BlockContext) => {
  const { inset, lines, markers } = blockLayout(context);

  const backgrounds = lines.map(
    (offset) =>
      `linear-gradient(${QUOTE_LINE}, ${QUOTE_LINE}) ${offsetCss(offset)} 0 / ${sizes.quoteLineWidth} 100% no-repeat`,
  );

  return {
    name: lines.length > 0 ? "mde-quote" : "mde-list",
    style: [
      `--mde-block-inset: ${offsetCss(inset)}`,
      ...(lines.length > 0
        ? [`--mde-quote-lines: ${backgrounds.join(", ")}`]
        : []),
    ].join("; "),
    markers,
  };
};
