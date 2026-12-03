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
  rem,
  SANS,
  SIZE,
  spaces,
  TABLE_BORDER,
  TABLE_HEAD,
} from "../theme-values";
import { FIGURE_PADDING } from "./figures/figure-metrics";
import { TABLE_PADDING, TABLE_ROW } from "./tables/table-metrics";

const LIST_STEP = spaces(5);
const TASK = rem(16);
const HANGING = `calc((1 + var(--mde-list-inner, 0)) * ${LIST_STEP})`;
const LIST_INDENT = `calc(var(--mde-list-depth, 0) * ${LIST_STEP})`;

const QUOTED_HEADING = `var(--mde-heading, ${QUOTE_INK})`;
const QUOTED_CODE = `var(--mde-code-ink, ${QUOTE_INK})`;

const ROUND = spaces(2);
const ROW = rem(TABLE_ROW);
const INNER = `inset -1px 0 0 ${TABLE_BORDER}, inset 0 -1px 0 ${TABLE_BORDER}`;
const SIDES = `inset 1px 0 0 ${TABLE_BORDER}, inset -1px 0 0 ${TABLE_BORDER}`;

/** WYSIWYG エディタの見た目の、selector ごとの style。 */
export const wysiwygStyles = {
  "&": { background: BACKGROUND, color: INK },
  "&.cm-focused": { outline: "none" },
  ".cm-scroller": { fontFamily: SANS },
  ".cm-content": {
    minWidth: "0",
    maxWidth: MEASURE,
    margin: "0 auto",
    padding: `${spaces(6)} ${spaces(8)} ${spaces(40)}`,
    fontSize: SIZE,
    lineHeight: LEADING,
    caretColor: CARET,
  },
  ".cm-line": { padding: "0" },
  ".mde-heading": {
    color: HEADING,
    fontSize: rem(16),
    fontWeight: "700",
    lineHeight: rem(24),
  },
  ".mde-heading-1": { fontSize: rem(28), lineHeight: rem(40) },
  ".mde-heading-2": {
    paddingTop: spaces(6),
    fontSize: rem(22),
    lineHeight: rem(32),
  },
  ".mde-heading-3": {
    paddingTop: spaces(4),
    fontSize: rem(18),
    lineHeight: rem(28),
  },
  ".mde-strong": { fontWeight: "700" },
  ".mde-emphasis": { fontStyle: "italic" },
  ".mde-strike": { textDecoration: "line-through", color: MUTED },
  ".mde-code": {
    padding: `${rem(2)} ${rem(4)}`,
    borderRadius: rem(4),
    background: CODE_BACKGROUND,
    color: CODE_INK,
    fontFamily: MONO,
    fontSize: rem(14),
    lineHeight: "0",
  },
  ".mde-heading-1 .mde-code": { fontSize: rem(26) },
  ".mde-heading-2 .mde-code": { fontSize: rem(20) },
  ".mde-heading-3 .mde-code": { fontSize: rem(16) },
  ".mde-table .mde-code, .mde-figure-line .mde-code": { fontSize: rem(13) },
  ".mde-link": {
    color: LINK,
    textDecoration: "underline",
    textUnderlineOffset: rem(3),
  },
  ".mde-footnote": {
    color: ACCENT,
    fontSize: rem(12),
    lineHeight: "0",
    verticalAlign: "super",
  },
  ".mde-blank": { lineHeight: rem(16) },
  ".mde-blank-tight": { lineHeight: rem(12) },
  ".cm-line.mde-list": {
    paddingInlineStart: `calc(var(--mde-quote-indent, 0px) + ${LIST_INDENT} + ${HANGING})`,
    textIndent: `calc(-1 * ${HANGING})`,
  },
  ".cm-line.mde-list-continuation": {
    textIndent: "var(--mde-list-code-spaces, 0px)",
  },
  ".mde-list-marker": {
    display: "inline-flex",
    justifyContent: "flex-end",
    inlineSize: LIST_STEP,
    boxSizing: "border-box",
    paddingInlineEnd: spaces(1),
    fontSize: SIZE,
    fontFamily: SANS,
    textIndent: "0",
    whiteSpace: "nowrap",
    fontVariantNumeric: "tabular-nums",
  },
  ".mde-list-task .mde-task": {
    marginInlineEnd: `calc(${LIST_STEP} - ${TASK})`,
  },
  ".mde-bullet": {
    justifyContent: "flex-start",
    paddingInlineStart: spaces(1),
    color: BULLET,
  },
  ".mde-task": {
    width: TASK,
    height: TASK,
    margin: "0",
    verticalAlign: rem(-2),
    accentColor: ACCENT,
  },
  ".mde-quote": {
    "--mde-quote-indent": spaces(4),
    paddingLeft: spaces(4),
    boxShadow: `inset 3px 0 0 ${QUOTE_LINE}`,
    color: QUOTE_INK,
  },
  ".mde-codeblock": {
    padding: `0 ${spaces(4)}`,
    background: CODE_BACKGROUND,
    color: CODE_INK,
    fontFamily: MONO,
    fontSize: rem(14),
    lineHeight: rem(21),
  },
  ".mde-quote.mde-heading": { color: QUOTED_HEADING },
  ".mde-quote.mde-codeblock": { color: QUOTED_CODE },
  ".mde-fence": { color: MUTED },
  ".mde-fence-quiet": {
    fontSize: rem(12),
    letterSpacing: "0.02em",
    textAlign: "right",
  },
  ".mde-codeblock-first": { borderRadius: `${ROUND} ${ROUND} 0 0` },
  ".mde-codeblock-last": { borderRadius: `0 0 ${ROUND} ${ROUND}` },
  ".mde-codeblock-first.mde-codeblock-last": { borderRadius: ROUND },
  ".mde-table-wrap": {
    paddingBlock: rem(TABLE_PADDING),
    overflowX: "auto",
  },
  ".mde-table": {
    borderSpacing: "0",
    borderRadius: ROUND,
    boxShadow: `inset 0 0 0 1px ${TABLE_BORDER}`,
    fontSize: rem(14),
  },
  ".mde-table th, .mde-table td": {
    height: ROW,
    padding: `0 ${spaces(4)}`,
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
    padding: `0 ${spaces(4)}`,
    boxShadow: SIDES,
    fontFamily: MONO,
    fontSize: rem(14),
    lineHeight: ROW,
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
  ".mde-figure": { paddingTop: rem(FIGURE_PADDING) },
  ".mde-figure img": {
    display: "block",
    maxWidth: "100%",
    height: "auto",
    borderRadius: spaces(2),
  },
  ".mde-figure-line": {
    color: CAPTION,
    fontSize: rem(14),
    lineHeight: rem(28),
    textAlign: "center",
  },
  ".mde-rule": {
    display: "inline-block",
    width: "100%",
    height: "1px",
    background: LINE,
    verticalAlign: "middle",
  },
};

/** WYSIWYG エディタの見た目。 */
export const wysiwygTheme = EditorView.theme(wysiwygStyles);
