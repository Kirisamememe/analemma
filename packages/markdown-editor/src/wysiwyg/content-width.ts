import { type Extension, StateEffect, StateField } from "@codemirror/state";
import { type EditorView, ViewPlugin } from "@codemirror/view";

import { markdownSizes } from "@analemma/markdown-theme";

/** 本文の幅と、行頭の字下げの幅(px)。 */
export type Widths = {
  /** 本文の幅。 */
  readonly width: number;
  /** 箇条書きの1段の幅。 */
  readonly listIndent: number;
  /** 引用の字下げの幅。 */
  readonly quoteIndent: number;
};

const DEFAULT = { width: 640, listIndent: 0, quoteIndent: 0 };
const setContentWidth = StateEffect.define<Widths>();

/** 本文を描く幅(px)を持つ、状態の field。 */
export const contentWidth = StateField.define<Widths>({
  create: () => DEFAULT,
  update: (value, transaction) =>
    transaction.effects.reduce(
      (current, effect) =>
        effect.is(setContentWidth) ? effect.value : current,
      value,
    ),
});

const pixels = (value: string): number => Number(value.replace("px", ""));

const measure = (view: EditorView, ruler: HTMLElement): void => {
  view.requestMeasure({
    key: contentWidth,
    read: () => {
      const style = getComputedStyle(view.contentDOM);
      const indent = getComputedStyle(ruler);

      return {
        width:
          view.contentDOM.clientWidth -
          pixels(style.paddingLeft) -
          pixels(style.paddingRight),
        listIndent: pixels(indent.width),
        quoteIndent: pixels(indent.height),
      };
    },
    write: (next) => {
      const before = view.state.field(contentWidth);

      if (
        next.width > 0 &&
        (next.width !== before.width ||
          next.listIndent !== before.listIndent ||
          next.quoteIndent !== before.quoteIndent)
      ) {
        queueMicrotask(() => {
          view.dispatch({ effects: setContentWidth.of(next) });
        });
      }
    },
  });
};

const measured = ViewPlugin.define((view) => {
  const ruler = view.dom.ownerDocument.createElement("div");
  Object.assign(ruler.style, {
    position: "absolute",
    visibility: "hidden",
    width: markdownSizes.listIndent,
    height: markdownSizes.quoteIndent,
  });
  view.dom.append(ruler);
  measure(view, ruler);

  return {
    destroy: () => {
      ruler.remove();
    },
    update: (update) => {
      if (update.geometryChanged) {
        measure(update.view, ruler);
      }
    },
  };
});

/** 本文を描く幅を測って、状態に持つ拡張。 */
export const measuredContentWidth: Extension = [contentWidth, measured];
