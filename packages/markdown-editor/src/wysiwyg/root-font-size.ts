import { type Extension, StateEffect, StateField } from "@codemirror/state";
import { type EditorView, ViewPlugin } from "@codemirror/view";

const DEFAULT = 16;
const setRootFontSize = StateEffect.define<number>();

/** 1rem の大きさ(px)を持つ、状態の field。 */
export const rootFontSize = StateField.define<number>({
  create: () => DEFAULT,
  update: (value, transaction) =>
    transaction.effects.reduce(
      (current, effect) =>
        effect.is(setRootFontSize) ? effect.value : current,
      value,
    ),
});

const measure = (view: EditorView): void => {
  view.requestMeasure({
    key: rootFontSize,
    read: () =>
      Number(
        getComputedStyle(
          view.dom.ownerDocument.documentElement,
        ).fontSize.replace("px", ""),
      ),
    write: (size) => {
      if (size > 0 && size !== view.state.field(rootFontSize)) {
        queueMicrotask(() => {
          view.dispatch({ effects: setRootFontSize.of(size) });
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

/** 1rem の大きさを測って、状態に持つ拡張。 */
export const measuredRootFontSize: Extension = [rootFontSize, measured];
