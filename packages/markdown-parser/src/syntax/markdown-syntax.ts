import { GFM, parser } from "@lezer/markdown";

import { blockQuote } from "./blocks/block-quote";
import { fencedCode } from "./blocks/fenced-code";
import { ManuscriptParser } from "./blocks/leading-bom";
import { orderedListBoundary } from "./blocks/ordered-list-boundary";
import { tableBoundary } from "./blocks/table-boundary";
import { directives } from "./directives";
import { cjkFriendlyEmphasis } from "./emphasis";
import { footnotes } from "./footnotes";

/** Markdown の構文を読む解析器。 */
export const markdownSyntax = new ManuscriptParser(
  parser.configure([
    GFM,
    fencedCode,
    blockQuote,
    orderedListBoundary,
    cjkFriendlyEmphasis,
    footnotes,
    directives,
    tableBoundary,
  ]),
);
