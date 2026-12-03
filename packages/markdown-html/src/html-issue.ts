import type { MarkdownIssueCode } from "@analemma/markdown-parser";

/** 許可していない要素を表す、誤りのコード。 */
export const DISALLOWED_HTML_ELEMENT = "disallowed-html-element";

/** 許可していない属性か、属性の値を表す、誤りのコード。 */
export const DISALLOWED_HTML_ATTRIBUTE = "disallowed-html-attribute";

/** HTML への変換が返す、誤りのコード(解析器の誤りのコードを含む)。 */
export type MarkdownHtmlIssueCode =
  | MarkdownIssueCode
  | typeof DISALLOWED_HTML_ATTRIBUTE
  | typeof DISALLOWED_HTML_ELEMENT;
