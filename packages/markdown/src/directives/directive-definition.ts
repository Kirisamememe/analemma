import type { ElementContent } from "hast";

/** 本文に書かれた directive。 */
export type DirectiveUse = {
  /** directive の名前。 */
  readonly name: string;
  /** 属性の名前と値。 */
  readonly attributes: Readonly<Record<string, string>>;
};

/** directive の書き方の誤りか、描けない理由。 */
export type DirectiveFault = {
  /** どの誤りかを表すコード。 */
  readonly code: string;
  /** 誤りに付随する値。 */
  readonly values?: Readonly<Record<string, string>>;
};

/** `[ ]` の中の HTML の構文木から、directive の場所に置く要素を作る関数。 */
export type DirectiveRender = (
  children: readonly ElementContent[],
) => readonly ElementContent[];

/** directive を描けるかを決めた結果。 */
export type DirectiveResolution =
  | {
      /** 描けない理由。 */
      readonly fault: DirectiveFault;
      /** 描く関数は持たない。 */
      readonly render?: never;
    }
  | {
      /** directive の場所に置く要素を作る関数。 */
      readonly render: DirectiveRender;
      /** 描けない理由は持たない。 */
      readonly fault?: never;
    };

/** 解析に使う、leaf の directive(`::名前`)の書き方。 */
export type DirectiveSyntax = {
  /** directive の名前。 */
  readonly name: string;
  /** 書き方を検査し、誤りを返す。 */
  readonly check?: (use: DirectiveUse) => readonly DirectiveFault[];
};

/** 解析と HTML への変換に使う、leaf の directive(`::名前`)の定義。 */
export type DirectiveDefinition = DirectiveSyntax & {
  /** 描けるかを決め、描けない理由か、描く関数を返す。 */
  readonly resolve: (use: DirectiveUse) => DirectiveResolution;
};
