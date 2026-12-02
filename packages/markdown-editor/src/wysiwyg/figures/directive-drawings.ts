import { StateEffect, StateField } from "@codemirror/state";

import type { DirectiveUse } from "@analemma/markdown-parser";

/** 行の上に描く画像。 */
export type FigureImage = {
  /** 画像の URL。 */
  readonly src: string;
  /** alt。 */
  readonly alt: string;
  /** 画像の幅(px)。 */
  readonly width?: number;
  /** 画像の高さ(px)。 */
  readonly height?: number;
};

/** WYSIWYG エディタでの、leaf の directive(`::名前`)の描き方。 */
export type DirectiveDrawing = {
  /** directive の名前。 */
  readonly name: string;
  /** directive の行の上に描く画像を返す。 */
  readonly figure: (use: DirectiveUse) => FigureImage | undefined;
};

/** directive の描き方の一覧を、状態に書く effect。 */
export const setDirectiveDrawings =
  StateEffect.define<readonly DirectiveDrawing[]>();

/** directive の描き方の一覧を持つ、状態の field。 */
export const directiveDrawings = StateField.define<readonly DirectiveDrawing[]>(
  {
    create: () => [],
    update: (value, transaction) =>
      transaction.effects.reduce(
        (current, effect) =>
          effect.is(setDirectiveDrawings) ? effect.value : current,
        value,
      ),
  },
);
