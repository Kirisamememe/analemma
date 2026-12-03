import type { Extension } from "@codemirror/state";
import { EditorView, layer, RectangleMarker } from "@codemirror/view";

import { LINKED_LINE } from "../theme-values";
import { isSameSpan, linkedLines } from "./linked-lines";
import { lineExtent } from "./rows";

const BAR = "mde-linked-bar";
const WIDTH = 3;

const bars = (view: EditorView): RectangleMarker[] => {
  const span = view.state.field(linkedLines);

  if (span === undefined) {
    return [];
  }

  const { scrollDOM } = view;
  const origin = scrollDOM.getBoundingClientRect().top - scrollDOM.scrollTop;
  const { top } = lineExtent(view, span.from);
  const { bottom } = lineExtent(view, span.to);

  return [new RectangleMarker(BAR, 0, top - origin, WIDTH, bottom - top)];
};

/** WYSIWYG エディタの左端に、もう片方のエディタで選択している行を示す、縦の線を引く拡張。 */
export const wysiwygBar: Extension = [
  linkedLines,
  layer({
    above: true,
    class: "mde-linked-layer",
    markers: bars,
    update: ({ docChanged, geometryChanged, startState, state }) =>
      docChanged ||
      geometryChanged ||
      !isSameSpan(startState.field(linkedLines), state.field(linkedLines)),
  }),
  EditorView.theme({ [`.${BAR}`]: { background: LINKED_LINE } }),
];
