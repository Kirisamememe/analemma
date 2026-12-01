import { GFM, parser } from "@lezer/markdown";

/** 編集中の本文の構文を読む解析器。 */
export const editorSyntax = parser.configure(GFM);
