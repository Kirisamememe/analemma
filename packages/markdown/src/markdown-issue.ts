/** 対応する定義が無い、ブロックの directive を表す、誤りのコード。 */
export const UNKNOWN_DIRECTIVE = "unknown-directive";

/** 許可していない要素を表す、誤りのコード。 */
export const DISALLOWED_HTML_ELEMENT = "disallowed-html-element";

/** 許可していない属性か、属性の値を表す、誤りのコード。 */
export const DISALLOWED_HTML_ATTRIBUTE = "disallowed-html-attribute";

/** この package が出す、誤りのコード。 */
export type MarkdownIssueCode =
  | typeof DISALLOWED_HTML_ATTRIBUTE
  | typeof DISALLOWED_HTML_ELEMENT
  | typeof UNKNOWN_DIRECTIVE;

/** 本文の誤り。 */
export type MarkdownIssue = {
  /** どの誤りかを表すコード。 */
  readonly code: string;
  /** 本文の文字列の中の、誤りの始まりの位置。 */
  readonly start: number;
  /** 本文の文字列の中の、誤りの終わりの位置。 */
  readonly end: number;
  /** 誤りに付随する値。 */
  readonly values: Readonly<Record<string, string>>;
};
