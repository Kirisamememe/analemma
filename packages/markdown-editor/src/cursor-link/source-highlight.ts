import {
  type EditorState,
  type Extension,
  RangeSet,
  type RangeValue,
} from "@codemirror/state";
import {
  Decoration,
  EditorView,
  GutterMarker,
  gutterLineClass,
} from "@codemirror/view";

import { BACKGROUND, INK, LINKED_BACKGROUND } from "../theme-values";
import { linkedLines } from "./linked-lines";

const LINKED = "mde-linked";

const lineMark = Decoration.line({ class: LINKED });

const gutterMark = new (class extends GutterMarker {
  override elementClass = LINKED;
})();

const onEachLine = <Value extends RangeValue>(
  state: EditorState,
  value: Value,
): RangeSet<Value> => {
  const span = state.field(linkedLines);

  if (span === undefined) {
    return RangeSet.of<Value>([]);
  }

  const first = state.doc.lineAt(span.from).number;
  const last = state.doc.lineAt(span.to).number;

  return RangeSet.of(
    Array.from({ length: last - first + 1 }, (_, index) =>
      value.range(state.doc.line(first + index).from),
    ),
  );
};

/** ソースエディタで、もう片方のエディタで選択している行の背景に、色を付ける拡張。 */
export const sourceHighlight: Extension = [
  linkedLines,
  EditorView.decorations.compute([linkedLines, "doc"], (state) =>
    onEachLine(state, lineMark),
  ),
  gutterLineClass.compute([linkedLines, "doc"], (state) =>
    onEachLine<GutterMarker>(state, gutterMark),
  ),
  EditorView.theme({
    [`.${LINKED}`]: { background: LINKED_BACKGROUND },
    [`.cm-gutterElement.${LINKED}`]: {
      background: `linear-gradient(${LINKED_BACKGROUND} 0 0), ${BACKGROUND}`,
      color: INK,
    },
  }),
];
