import type { DirectiveUse } from "../syntax/directives";

/** directive の書き方の誤りか、描けない理由。 */
export type DirectiveFault = {
  /** どの誤りかを表すコード。 */
  readonly code: string;
  /** 誤りに付随する値。 */
  readonly values?: Readonly<Record<string, string>>;
};

/** 解析に使う、leaf の directive(`::名前`)の書き方。 */
export type DirectiveSyntax = {
  /** directive の名前。 */
  readonly name: string;
  /** 書き方を検査し、誤りを返す。 */
  readonly check?: (use: DirectiveUse) => readonly DirectiveFault[];
};
