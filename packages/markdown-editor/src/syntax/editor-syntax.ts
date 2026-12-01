import { GFM, parser } from "@lezer/markdown";

import { footnotes } from "./footnotes";
import { leadingBom } from "./leading-bom";
import { tableBoundary } from "./table-boundary";

/** 編集中の本文の構文を読む解析器。 */
export const editorSyntax = parser.configure([
  GFM,
  footnotes,
  tableBoundary,
  leadingBom,
]);
