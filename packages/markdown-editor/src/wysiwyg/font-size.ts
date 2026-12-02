import { type Extension, StateEffect, StateField } from "@codemirror/state";
import { type EditorView, ViewPlugin } from "@codemirror/view";

const DEFAULT = 16;
const setFontSize = StateEffect.define<number>();

/** 本文の文字の大きさ(px)を持つ、状態の field。 */
export const fontSize = StateField.define<number>({
  create: () => DEFAULT,
  update: (value, transaction) =>
    transaction.effects.reduce(
      (current, effect) => (effect.is(setFontSize) ? effect.value : current),
      value,
    ),
});

const measure = (view: EditorView): void => {
  view.requestMeasure({
    key: fontSize,
    read: () =>
      Number(getComputedStyle(view.contentDOM).fontSize.replace("px", "")),
    write: (size) => {
      if (size > 0 && size !== view.state.field(fontSize)) {
        queueMicrotask(() => {
          view.dispatch({ effects: setFontSize.of(size) });
        });
      }
    },
  });
};

const measured = ViewPlugin.define((view) => {
  measure(view);

  return {
    update: (update) => {
      if (update.geometryChanged) {
        measure(update.view);
      }
    },
  };
});

/** 本文の文字の大きさを測って、状態に持つ拡張。 */
export const measuredFontSize: Extension = [fontSize, measured];
