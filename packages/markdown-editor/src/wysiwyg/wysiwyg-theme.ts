import { EditorView } from "@codemirror/view";

import {
  ACCENT,
  BACKGROUND,
  BULLET,
  CAPTION,
  CARET,
  CODE_BACKGROUND,
  CODE_INK,
  HEADING,
  INK,
  LEADING,
  LINE,
  LINK,
  MEASURE,
  MONO,
  MUTED,
  QUOTE_INK,
  QUOTE_LINE,
  SANS,
  SIZE,
  SPACE,
  TABLE_BORDER,
  TABLE_HEAD,
  times,
} from "../theme-values";
import { FIGURE_PADDING_RATIO } from "./figures/figure-metrics";
import { TABLE_LINES } from "./tables/table-looks";
import { TABLE_LINE_RATIO, TABLE_ROW_RATIO } from "./tables/table-metrics";

const LIST_WIDTH = "calc(var(--mde-list-width, 4) * var(--mde-list-unit))";
const HANGING = `calc(${LIST_WIDTH} + var(--mde-list-inner, 0) * var(--mde-list-unit))`;
const LIST_INDENT = "calc(var(--mde-list-indent, 0) * var(--mde-list-unit))";

const QUOTED_HEADING = `var(--mde-heading, ${QUOTE_INK})`;
const QUOTED_CODE = `var(--mde-code-ink, ${QUOTE_INK})`;

const ROUND = times(SPACE, 0.6);
const ROW = times(SIZE, TABLE_ROW_RATIO);
const TABLE_LINE = times(SIZE, TABLE_LINE_RATIO);
const LINES = `var(${TABLE_LINES})`;
const INNER = `inset -1px 0 0 ${TABLE_BORDER}, inset 0 -1px 0 ${TABLE_BORDER}`;
const SIDES = `inset 1px 0 0 ${TABLE_BORDER}, inset -1px 0 0 ${TABLE_BORDER}`;

/** WYSIWYG エディタの見た目。 */
export const wysiwygTheme = EditorView.theme({
  "@property --mde-list-unit": {
    syntax: '"<length>"',
    inherits: "true",
    initialValue: "0px",
  },
  "&": { background: BACKGROUND, color: INK },
  "&.cm-focused": { outline: "none" },
  ".cm-scroller": { fontFamily: SANS },
  ".cm-content": {
    "--mde-list-unit": "1ch",
    minWidth: "0",
    maxWidth: MEASURE,
    margin: "0 auto",
    padding: `${times(SPACE, 1.5)} ${times(SPACE, 2)} ${times(SPACE, 10)}`,
    fontSize: SIZE,
    lineHeight: LEADING,
    caretColor: CARET,
  },
  ".cm-line": { padding: "0" },
  ".mde-heading": { color: HEADING, fontWeight: "700", lineHeight: "1.4" },
  ".mde-heading-1": { fontSize: "1.75em" },
  ".mde-heading-2": { paddingTop: times(SPACE, 1.5), fontSize: "1.35em" },
  ".mde-heading-3": { paddingTop: SPACE, fontSize: "1.15em" },
  ".mde-strong": { fontWeight: "700" },
  ".mde-emphasis": { fontStyle: "italic" },
  ".mde-strike": { textDecoration: "line-through", color: MUTED },
  ".mde-code": {
    padding: "0.1em 0.35em",
    borderRadius: "0.3em",
    background: CODE_BACKGROUND,
    color: CODE_INK,
    fontFamily: MONO,
    fontSize: "0.88em",
  },
  ".mde-link": {
    color: LINK,
    textDecoration: "underline",
    textUnderlineOffset: "0.2em",
  },
  ".mde-footnote": { color: ACCENT, fontSize: "0.8em", verticalAlign: "super" },
  ".mde-blank": { lineHeight: times(SIZE, 1.15) },
  ".mde-blank-tight": { lineHeight: times(SIZE, 0.85) },
  ".cm-line.mde-list": {
    paddingInlineStart: `calc(var(--mde-quote-indent, 0px) + ${LIST_INDENT} + ${HANGING})`,
    textIndent: `calc(-1 * ${HANGING})`,
  },
  ".cm-line.mde-list-continuation": {
    textIndent: "var(--mde-list-code-spaces, 0px)",
  },
  ".mde-list-marker": {
    display: "inline-block",
    inlineSize: LIST_WIDTH,
    boxSizing: "border-box",
    paddingInlineEnd: "calc(0.5 * var(--mde-list-unit))",
    fontSize: SIZE,
    fontFamily: SANS,
    textAlign: "end",
    textIndent: "0",
    fontVariantNumeric: "tabular-nums",
  },
  ".mde-bullet, .mde-task": { "--mde-list-width": "4" },
  ".mde-list-task .mde-task": {
    marginInlineEnd: `calc(${LIST_WIDTH} - ${SIZE})`,
  },
  ".mde-bullet": {
    color: BULLET,
  },
  ".mde-task": {
    width: SIZE,
    height: SIZE,
    margin: `0 ${times(SIZE, 0.15)} 0 0`,
    verticalAlign: "-0.12em",
    accentColor: ACCENT,
  },
  ".mde-quote": {
    "--mde-quote-indent": SPACE,
    paddingLeft: SPACE,
    boxShadow: `inset 3px 0 0 ${QUOTE_LINE}`,
    color: QUOTE_INK,
  },
  ".mde-codeblock": {
    padding: `0 ${times(SPACE, 1.1)}`,
    background: CODE_BACKGROUND,
    color: CODE_INK,
    fontFamily: MONO,
    fontSize: times(SIZE, 0.85),
    lineHeight: times(SIZE, 1.6),
  },
  ".mde-quote.mde-heading": { color: QUOTED_HEADING },
  ".mde-quote.mde-codeblock": { color: QUOTED_CODE },
  ".mde-fence": { color: MUTED },
  ".mde-fence-quiet": {
    fontSize: times(SIZE, 0.72),
    letterSpacing: "0.02em",
    textAlign: "right",
  },
  ".mde-codeblock-first": { borderRadius: `${ROUND} ${ROUND} 0 0` },
  ".mde-codeblock-last": { borderRadius: `0 0 ${ROUND} ${ROUND}` },
  ".mde-codeblock-first.mde-codeblock-last": { borderRadius: ROUND },
  ".mde-table-wrap": {
    paddingBlock: `max(0px, calc((${LINES} * ${TABLE_LINE} - (${LINES} - 1) * ${ROW}) / 2))`,
    overflowX: "auto",
  },
  ".mde-table": {
    borderSpacing: "0",
    borderRadius: ROUND,
    boxShadow: `inset 0 0 0 1px ${TABLE_BORDER}`,
    fontSize: "0.92em",
  },
  ".mde-table th, .mde-table td": {
    height: ROW,
    padding: `0 ${times(SPACE, 1.1)}`,
    boxShadow: INNER,
    textAlign: "left",
    whiteSpace: "nowrap",
  },
  ".mde-table th": { background: TABLE_HEAD, fontWeight: "600" },
  ".mde-table th:first-child": { borderTopLeftRadius: ROUND },
  ".mde-table th:last-child": { borderTopRightRadius: ROUND },
  ".mde-table th:last-child, .mde-table td:last-child": {
    boxShadow: `inset 0 -1px 0 ${TABLE_BORDER}`,
  },
  ".mde-table tbody tr:last-child td": {
    boxShadow: `inset -1px 0 0 ${TABLE_BORDER}`,
  },
  ".mde-table tbody tr:last-child td:last-child": { boxShadow: "none" },
  ".mde-table thead:last-child th": {
    boxShadow: `inset -1px 0 0 ${TABLE_BORDER}`,
  },
  ".mde-table thead:last-child th:last-child": { boxShadow: "none" },
  ".mde-table-source": {
    padding: `0 ${times(SPACE, 1.1)}`,
    boxShadow: SIDES,
    fontFamily: MONO,
    fontSize: "0.82em",
    lineHeight: `max(${TABLE_LINE}, calc((${LINES} - 1) * ${ROW} / ${LINES}))`,
    whiteSpace: "pre",
  },
  ".mde-table-source-first": {
    borderRadius: `${ROUND} ${ROUND} 0 0`,
    boxShadow: `${SIDES}, inset 0 1px 0 ${TABLE_BORDER}`,
  },
  ".mde-table-source-last": {
    borderRadius: `0 0 ${ROUND} ${ROUND}`,
    boxShadow: `${SIDES}, inset 0 -1px 0 ${TABLE_BORDER}`,
  },
  ".mde-table-delimiter": { color: MUTED },
  ".mde-figure": { paddingTop: times(SIZE, FIGURE_PADDING_RATIO) },
  ".mde-figure img": {
    display: "block",
    maxWidth: "100%",
    height: "auto",
    borderRadius: times(SPACE, 0.5),
  },
  ".mde-figure-line": {
    color: CAPTION,
    fontSize: "0.82em",
    lineHeight: times(SIZE, 1.7),
    textAlign: "center",
  },
  ".mde-rule": {
    display: "inline-block",
    width: "100%",
    height: "1px",
    background: LINE,
    verticalAlign: "middle",
  },
});
