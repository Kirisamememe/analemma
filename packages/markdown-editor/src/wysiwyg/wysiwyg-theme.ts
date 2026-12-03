import { EditorView } from "@codemirror/view";

import {
  FIGURE_PADDING_TOP,
  inlineCodeFontSizes,
  markdownFontWeights as weights,
  markdownSizes as sizes,
  TABLE_PADDING_BLOCK,
  TABLE_ROW_HEIGHT,
} from "@analemma/markdown-theme";

import {
  ACCENT,
  BACKGROUND,
  BULLET,
  CAPTION,
  CARET,
  CODE_BACKGROUND,
  CODE_INK,
  CODE_LEADING,
  CODE_SIZE,
  GAP,
  GAP_AFTER_HEADING,
  H1_LEADING,
  H1_SIZE,
  H2_LEADING,
  H2_SIZE,
  H2_SPACE_BEFORE,
  H3_LEADING,
  H3_SIZE,
  H3_SPACE_BEFORE,
  H4_LEADING,
  H4_SIZE,
  HEADING,
  INK,
  LABEL_SIZE,
  LEADING,
  LINE,
  LINK,
  MEASURE,
  MONO,
  MUTED,
  QUOTE_INK,
  QUOTE_LINE,
  QUOTED_CODE,
  QUOTED_HEADING,
  rem,
  SANS,
  SIZE,
  SMALL_LEADING,
  SMALL_SIZE,
  spaces,
  TABLE_BORDER,
  TABLE_HEAD,
} from "../theme-values";

const LIST_STEP = sizes.listIndent;
const TASK = sizes.taskSize;
const HANGING = `calc((1 + var(--mde-list-inner, 0)) * ${LIST_STEP})`;
const LIST_INDENT = `calc(var(--mde-list-depth, 0) * ${LIST_STEP})`;

const ROUND = sizes.radius;
const HAIRLINE = sizes.lineWidth;
const ROW = rem(TABLE_ROW_HEIGHT);
const INNER = `inset -${HAIRLINE} 0 0 ${TABLE_BORDER}, inset 0 -${HAIRLINE} 0 ${TABLE_BORDER}`;
const SIDES = `inset ${HAIRLINE} 0 0 ${TABLE_BORDER}, inset -${HAIRLINE} 0 0 ${TABLE_BORDER}`;

/** WYSIWYG エディタの見た目の、selector ごとの style。 */
export const wysiwygStyles = {
  "&": { background: BACKGROUND, color: INK },
  "&.cm-focused": { outline: "none" },
  ".cm-scroller": { fontFamily: SANS },
  ".cm-content": {
    minWidth: "0",
    maxWidth: `calc(${MEASURE} + ${spaces(16)})`,
    margin: "0 auto",
    padding: `${spaces(6)} ${spaces(8)} ${spaces(40)}`,
    fontSize: SIZE,
    lineHeight: LEADING,
    caretColor: CARET,
  },
  ".cm-line": { padding: "0" },
  ".mde-heading": {
    color: HEADING,
    fontSize: H4_SIZE,
    fontWeight: weights.heading,
    lineHeight: H4_LEADING,
  },
  ".mde-heading-1": { fontSize: H1_SIZE, lineHeight: H1_LEADING },
  ".mde-heading-2": {
    paddingTop: H2_SPACE_BEFORE,
    fontSize: H2_SIZE,
    lineHeight: H2_LEADING,
  },
  ".mde-heading-3": {
    paddingTop: H3_SPACE_BEFORE,
    fontSize: H3_SIZE,
    lineHeight: H3_LEADING,
  },
  ".mde-strong": { fontWeight: weights.strong },
  ".mde-emphasis": { fontStyle: "italic" },
  ".mde-strike": { textDecoration: "line-through", color: MUTED },
  ".mde-code": {
    padding: sizes.inlineCodePadding,
    borderRadius: sizes.inlineCodeRadius,
    background: CODE_BACKGROUND,
    color: CODE_INK,
    fontFamily: MONO,
    fontSize: CODE_SIZE,
    lineHeight: "0",
  },
  ".mde-heading .mde-code": { fontSize: inlineCodeFontSizes.h4 },
  ".mde-heading-1 .mde-code": { fontSize: inlineCodeFontSizes.h1 },
  ".mde-heading-2 .mde-code": { fontSize: inlineCodeFontSizes.h2 },
  ".mde-heading-3 .mde-code": { fontSize: inlineCodeFontSizes.h3 },
  ".mde-table .mde-code, .mde-figure-line .mde-code": {
    fontSize: inlineCodeFontSizes.small,
  },
  ".mde-link": {
    color: LINK,
    textDecoration: "underline",
    textUnderlineOffset: sizes.linkUnderlineOffset,
  },
  ".mde-footnote": {
    color: ACCENT,
    fontSize: LABEL_SIZE,
    lineHeight: "0",
    verticalAlign: "super",
  },
  ".mde-blank": { lineHeight: GAP },
  ".mde-blank-tight": { lineHeight: GAP_AFTER_HEADING },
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
    paddingInlineStart: sizes.bulletInset,
    color: BULLET,
  },
  ".mde-task": {
    width: TASK,
    height: TASK,
    margin: "0",
    verticalAlign: sizes.taskVerticalAlign,
    accentColor: ACCENT,
  },
  ".mde-quote": {
    "--mde-quote-indent": sizes.quoteIndent,
    paddingLeft: sizes.quoteIndent,
    boxShadow: `inset ${sizes.quoteLineWidth} 0 0 ${QUOTE_LINE}`,
    color: QUOTE_INK,
  },
  ".mde-codeblock": {
    padding: `0 ${sizes.codePadding}`,
    background: CODE_BACKGROUND,
    color: CODE_INK,
    fontFamily: MONO,
    fontSize: CODE_SIZE,
    lineHeight: CODE_LEADING,
  },
  ".mde-quote.mde-heading": { color: QUOTED_HEADING },
  ".mde-quote.mde-codeblock": { color: QUOTED_CODE },
  ".mde-fence": { color: MUTED },
  ".mde-fence-quiet": {
    fontSize: LABEL_SIZE,
    letterSpacing: sizes.codeLabelLetterSpacing,
    textAlign: "right",
  },
  ".mde-codeblock-first": { borderRadius: `${ROUND} ${ROUND} 0 0` },
  ".mde-codeblock-last": { borderRadius: `0 0 ${ROUND} ${ROUND}` },
  ".mde-codeblock-first.mde-codeblock-last": { borderRadius: ROUND },
  ".mde-block": { display: "flex" },
  ".mde-block-indent": { paddingInlineStart: LIST_STEP },
  ".mde-block > .mde-list-marker": {
    flexShrink: "0",
    alignSelf: "flex-start",
  },
  ".mde-block > :is(.mde-block, .mde-table-wrap, .mde-figure)": {
    minWidth: "0",
    flex: "1",
  },
  ".mde-figure-line .mde-list-marker": { display: "none" },
  ".cm-line.mde-list.mde-figure-line": { textIndent: "0" },
  ".cm-line.mde-figure-line:has(.mde-task)": { textAlign: "start" },
  ".cm-line.mde-figure-line.mde-list-task": {
    textIndent: `calc(-1 * ${LIST_STEP})`,
  },
  ".cm-line:is(.mde-figure-line, .mde-quote-nested):not(.mde-table-source)": {
    boxShadow: "none",
  },
  ".cm-line.mde-quote:is(.mde-figure-line, .mde-table-source), .cm-line.mde-quote-nested:not(.mde-list)":
    {
      paddingInlineStart: "var(--mde-block-inset)",
      background: "var(--mde-quote-lines)",
    },
  ".cm-line.mde-quote-nested": {
    "--mde-quote-indent": `calc(var(--mde-block-quotes) * ${sizes.quoteIndent})`,
    background: "var(--mde-quote-lines)",
  },
  ".cm-line.mde-quote-nested.mde-codeblock": {
    backgroundColor: CODE_BACKGROUND,
  },
  ".mde-table-source .mde-list-marker": { verticalAlign: "top" },
  ":is(.mde-table-source.mde-quote, .mde-quote-nested) .mde-list-marker": {
    position: "relative",
    insetInlineEnd: `calc((var(--mde-block-quotes) - var(--mde-marker-quotes, 0)) * ${sizes.quoteIndent})`,
  },
  ".mde-table-wrap": {
    paddingBlock: rem(TABLE_PADDING_BLOCK),
    overflowX: "auto",
  },
  ".mde-table": {
    borderSpacing: "0",
    borderRadius: ROUND,
    boxShadow: `inset 0 0 0 ${HAIRLINE} ${TABLE_BORDER}`,
    fontSize: SMALL_SIZE,
  },
  ".mde-table th, .mde-table td": {
    height: ROW,
    padding: `0 ${sizes.cellPadding}`,
    boxShadow: INNER,
    textAlign: "left",
    whiteSpace: "nowrap",
  },
  ".mde-table th": { background: TABLE_HEAD, fontWeight: weights.tableHead },
  ".mde-table th:first-child": { borderTopLeftRadius: ROUND },
  ".mde-table th:last-child": { borderTopRightRadius: ROUND },
  ".mde-table th:last-child, .mde-table td:last-child": {
    boxShadow: `inset 0 -${HAIRLINE} 0 ${TABLE_BORDER}`,
  },
  ".mde-table tbody tr:last-child td": {
    boxShadow: `inset -${HAIRLINE} 0 0 ${TABLE_BORDER}`,
  },
  ".mde-table tbody tr:last-child td:last-child": { boxShadow: "none" },
  ".mde-table thead:last-child th": {
    boxShadow: `inset -${HAIRLINE} 0 0 ${TABLE_BORDER}`,
  },
  ".mde-table thead:last-child th:last-child": { boxShadow: "none" },
  ".mde-table-source": {
    padding: `0 ${sizes.cellPadding}`,
    boxShadow: SIDES,
    fontFamily: MONO,
    fontSize: rem(14),
    lineHeight: ROW,
    whiteSpace: "pre",
  },
  ".mde-table-source-first": {
    borderRadius: `${ROUND} ${ROUND} 0 0`,
    boxShadow: `${SIDES}, inset 0 ${HAIRLINE} 0 ${TABLE_BORDER}`,
  },
  ".mde-table-source-last": {
    borderRadius: `0 0 ${ROUND} ${ROUND}`,
    boxShadow: `${SIDES}, inset 0 -${HAIRLINE} 0 ${TABLE_BORDER}`,
  },
  ".mde-table-delimiter": { color: MUTED },
  ".mde-figure": { paddingTop: rem(FIGURE_PADDING_TOP) },
  ".mde-figure img": {
    display: "block",
    maxWidth: "100%",
    height: "auto",
    borderRadius: ROUND,
  },
  ".mde-figure-line": {
    color: CAPTION,
    fontSize: SMALL_SIZE,
    lineHeight: SMALL_LEADING,
    textAlign: "center",
  },
  ".mde-rule": {
    display: "inline-block",
    width: "100%",
    height: HAIRLINE,
    background: LINE,
    verticalAlign: "middle",
  },
};

/** WYSIWYG エディタの見た目。 */
export const wysiwygTheme = EditorView.theme(wysiwygStyles);
