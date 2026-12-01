/** 対応する定義が無い、ブロックの directive を表す、誤りのコード。 */
export const UNKNOWN_DIRECTIVE = "unknown-directive";

/** 許可していない要素を表す、誤りのコード。 */
export const DISALLOWED_HTML_ELEMENT = "disallowed-html-element";

/** 許可していない属性か、属性の値を表す、誤りのコード。 */
export const DISALLOWED_HTML_ATTRIBUTE = "disallowed-html-attribute";

/** directive に、要る属性が無いか、値が空であることを表す、誤りのコード。 */
export const MISSING_DIRECTIVE_ATTRIBUTE = "missing-directive-attribute";

/** directive に、使えない属性があることを表す、誤りのコード。 */
export const UNKNOWN_DIRECTIVE_ATTRIBUTE = "unknown-directive-attribute";

/** 画像の一覧に、ID の画像が無いことを表す、誤りのコード。 */
export const IMAGE_NOT_FOUND = "image-not-found";

/** この package が出す、誤りのコード。 */
export type MarkdownIssueCode =
  | typeof DISALLOWED_HTML_ATTRIBUTE
  | typeof DISALLOWED_HTML_ELEMENT
  | typeof IMAGE_NOT_FOUND
  | typeof MISSING_DIRECTIVE_ATTRIBUTE
  | typeof UNKNOWN_DIRECTIVE
  | typeof UNKNOWN_DIRECTIVE_ATTRIBUTE;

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
