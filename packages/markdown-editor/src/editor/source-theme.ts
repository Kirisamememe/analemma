import { EditorView } from "@codemirror/view";

import {
  BACKGROUND,
  CARET,
  INK,
  LINE_NUMBER,
  MONO,
  SIZE,
  SPACE,
  times,
} from "../theme-values";

/** ソースエディタの見た目。 */
export const sourceTheme = EditorView.theme({
  "&": { background: BACKGROUND, color: INK },
  "&.cm-focused": { outline: "none" },
  ".cm-scroller": {
    fontFamily: MONO,
    fontSize: times(SIZE, 0.82),
    lineHeight: "1.7",
  },
  ".cm-content": {
    padding: `${times(SPACE, 1.5)} 0 ${times(SPACE, 10)}`,
    caretColor: CARET,
  },
  ".cm-line": { padding: `0 ${times(SPACE, 1.5)} 0 ${times(SPACE, 0.5)}` },
  ".cm-gutters": {
    border: "none",
    background: BACKGROUND,
    color: LINE_NUMBER,
  },
  ".cm-lineNumbers .cm-gutterElement": {
    padding: `0 ${times(SPACE, 0.5)} 0 ${SPACE}`,
    fontVariantNumeric: "tabular-nums",
  },
});
