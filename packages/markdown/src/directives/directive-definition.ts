import type { ElementContent } from "hast";

/** 本文に書かれた directive。 */
export type DirectiveUse = {
  /** directive の名前。 */
  readonly name: string;
  /** 属性の名前と値。 */
  readonly attributes: Readonly<Record<string, string>>;
};

/** directive の書き方の誤りか、描けなかった理由。 */
export type DirectiveFault = {
  /** どの誤りかを表すコード。 */
  readonly code: string;
  /** 誤りに付随する値。 */
  readonly values?: Readonly<Record<string, string>>;
};

/** 描くときに定義に渡す directive。 */
export type DirectiveContent = DirectiveUse & {
  /** `[ ]` の中を、HTML の構文木にしたもの。 */
  readonly children: readonly ElementContent[];
};

/** directive を描いた結果。 */
export type DirectiveOutcome =
  | {
      /** directive の場所に置く、HTML の構文木。 */
      readonly nodes: readonly ElementContent[];
    }
  | {
      /** 描けなかった理由。 */
      readonly fault: DirectiveFault;
    };

/** leaf の directive(`::名前`)の定義。 */
export type DirectiveDefinition = {
  /** directive の名前。 */
  readonly name: string;
  /** 書き方を検査し、誤りを返す。 */
  readonly check?: (use: DirectiveUse) => readonly DirectiveFault[];
  /** HTML の構文木にする。 */
  readonly render?: (content: DirectiveContent) => DirectiveOutcome;
};
