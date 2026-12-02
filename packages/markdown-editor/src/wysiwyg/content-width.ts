import { type Extension, StateEffect, StateField } from "@codemirror/state";
import { type EditorView, ViewPlugin } from "@codemirror/view";

const DEFAULT = 640;
const setContentWidth = StateEffect.define<number>();

/** 本文を描く幅(px)を持つ、状態の field。 */
export const contentWidth = StateField.define<number>({
  create: () => DEFAULT,
  update: (value, transaction) =>
    transaction.effects.reduce(
      (current, effect) =>
        effect.is(setContentWidth) ? effect.value : current,
      value,
    ),
});

const pixels = (value: string): number => Number(value.replace("px", ""));

const measure = (view: EditorView): void => {
  view.requestMeasure({
    key: contentWidth,
    read: () => {
      const style = getComputedStyle(view.contentDOM);

      return (
        view.contentDOM.clientWidth -
        pixels(style.paddingLeft) -
        pixels(style.paddingRight)
      );
    },
    write: (width) => {
      if (width > 0 && width !== view.state.field(contentWidth)) {
        queueMicrotask(() => {
          view.dispatch({ effects: setContentWidth.of(width) });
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

/** 本文を描く幅を測って、状態に持つ拡張。 */
export const measuredContentWidth: Extension = [contentWidth, measured];
