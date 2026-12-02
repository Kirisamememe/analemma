import { GFM, parser } from "@lezer/markdown";

import { blockQuote } from "./block-quote";
import { directives } from "./directives";
import { cjkFriendlyEmphasis } from "./emphasis";
import { footnotes } from "./footnotes";
import { leadingBom } from "./leading-bom";
import { tableBoundary } from "./table-boundary";

/** 編集中の本文の構文を読む解析器。 */
export const editorSyntax = parser.configure([
  GFM,
  blockQuote,
  cjkFriendlyEmphasis,
  footnotes,
  directives,
  tableBoundary,
  leadingBom,
]);
