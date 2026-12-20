import type { ElementContent } from "hast";

import type {
  DirectiveFault,
  DirectiveSyntax,
  DirectiveUse,
} from "@analemma/markdown-parser";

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
      /** 代わりのものを描くときに知らせる誤り。 */
      readonly fault?: DirectiveFault;
    };

/** 解析と HTML への変換に使う、leaf の directive(`::名前`)の定義。 */
export type DirectiveDefinition = DirectiveSyntax & {
  /** 描けるかを決め、描く関数と誤りの、片方か両方を返す。 */
  readonly resolve: (use: DirectiveUse) => DirectiveResolution;
};
