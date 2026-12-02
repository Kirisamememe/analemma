import { StateEffect, StateField } from "@codemirror/state";

import type { MarkdownImage } from "@analemma/markdown";

/** 画像の ID から引ける、画像の一覧。 */
export type ImageList = ReadonlyMap<string, MarkdownImage>;

/** 画像の一覧を、状態に書く effect。 */
export const setImages = StateEffect.define<ImageList>();

/** 画像の一覧を持つ、状態の field。 */
export const imageList = StateField.define<ImageList>({
  create: () => new Map(),
  update: (value, transaction) =>
    transaction.effects.reduce(
      (current, effect) => (effect.is(setImages) ? effect.value : current),
      value,
    ),
});
