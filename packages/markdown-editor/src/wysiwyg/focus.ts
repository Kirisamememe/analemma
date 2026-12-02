import { StateEffect, StateField } from "@codemirror/state";

/** WYSIWYG エディタにフォーカスがあるかを、状態に書く effect。 */
export const setFocused = StateEffect.define<boolean>();

/** WYSIWYG エディタにフォーカスがあるかを持つ、状態の field。 */
export const focused = StateField.define<boolean>({
  create: () => false,
  update: (value, transaction) =>
    transaction.effects.reduce(
      (current, effect) => (effect.is(setFocused) ? effect.value : current),
      value || transaction.isUserEvent("select.pointer"),
    ),
});
