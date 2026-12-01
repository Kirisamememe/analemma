/** 対応する定義が無い、ブロックの directive を表す、誤りのコード。 */
export const UNKNOWN_DIRECTIVE = "unknown-directive";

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
