import { EditorView } from "@codemirror/view";

import { cssValue, markdownVariables as theme } from "@analemma/markdown-theme";

import {
  BACKGROUND,
  CARET,
  CONTENT_TOP,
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
    padding: `${CONTENT_TOP} 0 ${spaces(40)}`,
    caretColor: CARET,
    anchorName: "var(--mde-source-anchor, none)",
  },
  ".cm-line": { padding: `0 ${spaces(6)} 0 ${spaces(2)}` },
  ".mde-syntax-mark": { color: cssValue(theme.syntaxMark) },
  ".mde-syntax-heading, .mde-syntax-link": {
    color: cssValue(theme.syntaxHeading),
  },
  ".mde-syntax-emphasis, .mde-syntax-directive": {
    color: cssValue(theme.syntaxEmphasis),
  },
  ".mde-syntax-quote, .mde-syntax-url": { color: cssValue(theme.syntaxUrl) },
  ".mde-syntax-code": { color: cssValue(theme.syntaxCode) },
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
