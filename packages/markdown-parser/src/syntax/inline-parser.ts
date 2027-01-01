import type { InlineContext, InlineParser } from "@lezer/markdown";

/** インライン記法を読む関数が受け取るもの。 */
export type InlineInput = {
  /** インラインの解析の文脈。 */
  readonly cx: InlineContext;
  /** 今の位置の文字のコード。 */
  readonly next: number;
  /** 本文の文字列の中の、今の位置。 */
  readonly pos: number;
};

/** インライン記法のパーサーの定義。 */
export type InlineReader = {
  /** パーサーの名前。 */
  readonly name: string;
  /** この名前のパーサーの前に置く。 */
  readonly before?: string;
  /** 記法が始まる文字のコード。 */
  readonly starts: readonly number[];
  /** インライン記法を読む関数。 */
  readonly read: (input: InlineInput) => number;
};

/** インライン記法のパーサーの定義を、解析器に渡す形にする。 */
export const inlineParser = ({
  before,
  name,
  read,
  starts,
}: InlineReader): InlineParser => ({
  name,
  ...(before === undefined ? {} : { before }),
  parse: (...[cx, next, pos]: Parameters<InlineParser["parse"]>) =>
    starts.includes(next) ? read({ cx, next, pos }) : -1,
});
