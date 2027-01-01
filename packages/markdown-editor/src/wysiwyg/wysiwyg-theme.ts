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
  CONTENT_TOP,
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
const INSET = "var(--mde-block-inset, 0px)";
const TABLE_PADDING = rem(TABLE_PADDING_BLOCK);

const ROUND = sizes.radius;
const HAIRLINE = sizes.lineWidth;
const ROW = rem(TABLE_ROW_HEIGHT);
const INNER = `inset -${HAIRLINE} 0 0 ${TABLE_BORDER}, inset 0 -${HAIRLINE} 0 ${TABLE_BORDER}`;
const SIDES = `inset ${HAIRLINE} 0 0 ${TABLE_BORDER}, inset -${HAIRLINE} 0 0 ${TABLE_BORDER}`;

/** WYSIWYG エディタの見た目の、selector ごとの style。 */
export const wysiwygStyles = {
  "&": { background: BACKGROUND, color: INK },
  "&.cm-focused": { outline: "none" },
  ".cm-scroller": {
    fontFamily: SANS,
    scrollbarGutter: "stable both-edges", // 幅を取るスクロールバーが出ても、本文の中心をずらさない
  },
  ".cm-content": {
    minWidth: "0",
    maxWidth: `calc(${MEASURE} + ${spaces(16)})`,
    margin: "0 auto",
    padding: `${CONTENT_TOP} ${spaces(8)} ${spaces(40)}`,
    fontSize: SIZE,
    lineHeight: LEADING,
    caretColor: CARET,
  },
  ".cm-line": { padding: "0" },
  ".mde-list, .mde-quote": {
    position: "relative",
    paddingInlineStart: INSET,
    background: "var(--mde-quote-lines, none)",
  },
  ".mde-quote": {
    color: QUOTE_INK,
    "--mde-heading-ink": QUOTED_HEADING,
    "--mde-code-ink": QUOTED_CODE,
  },
  ".mde-heading": {
    color: `var(--mde-heading-ink, ${HEADING})`,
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
    color: LINK,
    fontSize: LABEL_SIZE,
    lineHeight: "0",
    verticalAlign: "super",
  },
  ".mde-blank": { lineHeight: GAP },
  ".mde-blank-tight": { lineHeight: GAP_AFTER_HEADING },
  ".cm-line.mde-list-continuation": {
    textIndent: "var(--mde-list-code-spaces, 0px)",
  },
  ".mde-list-marker": {
    position: "absolute",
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
    marginInlineStart: `calc(-1 * ${LIST_STEP})`,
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
    margin: `calc(calc(${LEADING} - ${TASK}) / 2) 0`,
    verticalAlign: "top",
    accentColor: ACCENT,
  },
  ".mde-codeblock, .mde-table-source": {
    position: "relative",
    isolation: "isolate",
  },
  ".mde-codeblock::before, .mde-table-source::before": {
    content: '""',
    position: "absolute",
    inset: "0",
    insetInlineStart: INSET,
    zIndex: "-1",
    pointerEvents: "none",
  },
  ".mde-codeblock": {
    paddingInlineStart: `calc(${INSET} + ${sizes.codePadding})`,
    paddingInlineEnd: sizes.codePadding,
    color: `var(--mde-code-ink, ${CODE_INK})`,
    fontFamily: MONO,
    fontSize: CODE_SIZE,
    lineHeight: CODE_LEADING,
  },
  ".mde-codeblock::before": { background: CODE_BACKGROUND },
  ".mde-fence": { color: MUTED },
  ".mde-fence-quiet": {
    fontSize: LABEL_SIZE,
    letterSpacing: sizes.codeLabelLetterSpacing,
    textAlign: "right",
  },
  ".mde-codeblock-first::before": { borderRadius: `${ROUND} ${ROUND} 0 0` },
  ".mde-codeblock-last::before": { borderRadius: `0 0 ${ROUND} ${ROUND}` },
  ".mde-codeblock-first.mde-codeblock-last::before": { borderRadius: ROUND },
  ".mde-figure-line .mde-list-marker": { display: "none" },
  ".mde-list-marker:has(~ .mde-table-wrap), .mde-table-source-first .mde-list-marker":
    {
      top: TABLE_PADDING,
      lineHeight: ROW,
    },
  ".mde-table-wrap": {
    paddingBlock: TABLE_PADDING,
    overflowX: "auto",
  },
  ".mde-table": {
    borderSpacing: "0",
    borderRadius: ROUND,
    outline: `${HAIRLINE} solid ${TABLE_BORDER}`,
    outlineOffset: `-${HAIRLINE}`,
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
  ".mde-table thead:has(+ tbody:empty) th": {
    boxShadow: `inset -${HAIRLINE} 0 0 ${TABLE_BORDER}`,
  },
  ".mde-table thead:has(+ tbody:empty) th:first-child": {
    borderBottomLeftRadius: ROUND,
  },
  ".mde-table thead:has(+ tbody:empty) th:last-child": {
    borderBottomRightRadius: ROUND,
    boxShadow: "none",
  },
  ".mde-table-source": {
    paddingInlineStart: `calc(${INSET} + ${sizes.cellPadding})`,
    paddingInlineEnd: sizes.cellPadding,
    fontFamily: MONO,
    fontSize: rem(14),
    lineHeight: ROW,
    whiteSpace: "pre",
  },
  ".mde-table-source::before": { boxShadow: SIDES },
  ".mde-table-source-first::before": {
    borderRadius: `${ROUND} ${ROUND} 0 0`,
    boxShadow: `${SIDES}, inset 0 ${HAIRLINE} 0 ${TABLE_BORDER}`,
  },
  ".mde-table-source-last::before": {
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
  ".mde-figure img[width][height]": { maxWidth: sizes.figureMaxWidth },
  ".mde-figure img:not([width]):not([height])": {
    maxHeight: sizes.figureMaxHeight,
  },
  ".mde-figure-line": {
    color: CAPTION,
    fontSize: SMALL_SIZE,
    lineHeight: SMALL_LEADING,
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
