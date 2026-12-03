import { EditorView } from "@codemirror/view";

import {
  BACKGROUND,
  CARET,
  INK,
  LINE_NUMBER,
  MONO,
  rem,
  spaces,
} from "../theme-values";

/** ソースエディタの見た目の、selector ごとの style。 */
export const sourceStyles = {
  "&": { background: BACKGROUND, color: INK },
  "&.cm-focused": { outline: "none" },
  ".cm-scroller": {
    fontFamily: MONO,
    fontSize: rem(14),
    lineHeight: rem(21),
  },
  ".cm-content": {
    padding: `${spaces(6)} 0 ${spaces(40)}`,
    caretColor: CARET,
  },
  ".cm-line": { padding: `0 ${spaces(6)} 0 ${spaces(2)}` },
  ".cm-gutters": {
    border: "none",
    background: BACKGROUND,
    color: LINE_NUMBER,
  },
  ".cm-lineNumbers .cm-gutterElement": {
    padding: `0 ${spaces(2)} 0 ${spaces(4)}`,
    fontVariantNumeric: "tabular-nums",
  },
};

/** ソースエディタの見た目。 */
export const sourceTheme = EditorView.theme(sourceStyles);
