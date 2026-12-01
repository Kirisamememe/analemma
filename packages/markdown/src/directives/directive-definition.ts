/** 本文に書かれた directive。 */
export type DirectiveUse = {
  /** directive の名前。 */
  readonly name: string;
  /** 属性の名前と値。 */
  readonly attributes: Readonly<Record<string, string>>;
};

/** directive の書き方の誤り。 */
export type DirectiveFault = {
  /** どの誤りかを表すコード。 */
  readonly code: string;
  /** 誤りに付随する値。 */
  readonly values?: Readonly<Record<string, string>>;
};

/** leaf の directive(`::名前`)の定義。 */
export type DirectiveDefinition = {
  /** directive の名前。 */
  readonly name: string;
  /** 書き方を検査し、誤りを返す。 */
  readonly check?: (use: DirectiveUse) => readonly DirectiveFault[];
};
