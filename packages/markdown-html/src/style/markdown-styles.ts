import {
  cssValue,
  FIGURE_PADDING_TOP,
  inlineCodeFontSizes,
  markdownFontWeights as weights,
  markdownSizes as sizes,
  markdownVariables as theme,
  rem,
  TABLE_PADDING_BLOCK,
  TABLE_ROW_HEIGHT,
} from "@analemma/markdown-theme";

const MUTED = cssValue(theme.muted);
const LINE = cssValue(theme.line);
const GAP = cssValue(theme.gap);
const LEADING = cssValue(theme.lineHeight);
const CODE_BACKGROUND = cssValue(theme.codeBackground);
const CODE_INK = cssValue(theme.codeInk);
const CODE_SIZE = cssValue(theme.codeFontSize);
const CODE_LEADING = cssValue(theme.codeLineHeight);
const MONO = cssValue(theme.fontMono);
const SMALL_SIZE = cssValue(theme.smallFontSize);
const SMALL_LEADING = cssValue(theme.smallLineHeight);
const TABLE_LINE = cssValue(theme.tableLine);

const ROUND = sizes.radius;
const HAIRLINE = sizes.lineWidth;
const TASK = sizes.taskSize;
const AROUND_TABLE = `calc(${GAP} + ${rem(TABLE_PADDING_BLOCK)})`;

const CHECK =
  "polygon(20.6% 57.5%, 29.4% 48.7%, 40.6% 59.9%, 70.6% 30%, 79.4% 38.8%, 40.6% 77.6%)";

// ---------------------------------------------
// 文字の見た目とブロックの間隔
// ---------------------------------------------

const text = {
  "&": {
    maxInlineSize: cssValue(theme.measure),
    color: cssValue(theme.ink),
    fontFamily: cssValue(theme.font),
    fontSize: cssValue(theme.fontSize),
    lineHeight: LEADING,
    overflowWrap: "anywhere",
  },
  "h1, h2, h3, h4, h5, h6, p, ul, ol, li, blockquote, pre, table, figure, figcaption, hr, section":
    { margin: "0" },
  "& > * + *": { marginBlockStart: GAP },
  "blockquote > * + *, li > * + *": { marginBlockStart: GAP },
  "& > :is(h1, h2, h3, h4, h5, h6) + *": {
    marginBlockStart: cssValue(theme.gapAfterHeading),
  },
  "h1, h2, h3, h4, h5, h6": {
    color: cssValue(theme.heading),
    fontSize: cssValue(theme.h4FontSize),
    fontWeight: weights.heading,
    lineHeight: cssValue(theme.h4LineHeight),
  },
  h1: {
    fontSize: cssValue(theme.h1FontSize),
    lineHeight: cssValue(theme.h1LineHeight),
  },
  h2: {
    paddingBlockStart: cssValue(theme.h2SpaceBefore),
    fontSize: cssValue(theme.h2FontSize),
    lineHeight: cssValue(theme.h2LineHeight),
  },
  h3: {
    paddingBlockStart: cssValue(theme.h3SpaceBefore),
    fontSize: cssValue(theme.h3FontSize),
    lineHeight: cssValue(theme.h3LineHeight),
  },
  strong: { fontWeight: weights.strong },
  del: { color: MUTED },
  a: {
    color: cssValue(theme.link),
    textDecoration: "underline",
    textUnderlineOffset: sizes.linkUnderlineOffset,
  },
};

// ---------------------------------------------
// コード
// ---------------------------------------------

const code = {
  code: {
    padding: sizes.inlineCodePadding,
    borderRadius: sizes.inlineCodeRadius,
    background: CODE_BACKGROUND,
    color: CODE_INK,
    fontFamily: MONO,
    fontSize: CODE_SIZE,
    lineHeight: "0",
  },
  ":is(h1, h2, h3, h4, h5, h6) code": { fontSize: inlineCodeFontSizes.h4 },
  "h1 code": { fontSize: inlineCodeFontSizes.h1 },
  "h2 code": { fontSize: inlineCodeFontSizes.h2 },
  "h3 code": { fontSize: inlineCodeFontSizes.h3 },
  "table code, figcaption code": { fontSize: inlineCodeFontSizes.small },
  pre: {
    position: "relative",
    padding: `${CODE_LEADING} ${sizes.codePadding}`,
    borderRadius: ROUND,
    background: CODE_BACKGROUND,
    color: CODE_INK,
    fontFamily: MONO,
    fontSize: CODE_SIZE,
    lineHeight: CODE_LEADING,
    overflowX: "auto",
    overflowWrap: "normal",
  },
  "pre code": {
    padding: "0",
    borderRadius: "0",
    background: "none",
    fontSize: "inherit",
    lineHeight: "inherit",
  },
  "pre[data-language]::before": {
    content: "attr(data-language)",
    position: "absolute",
    insetBlockStart: "0",
    insetInlineEnd: sizes.codePadding,
    color: MUTED,
    fontSize: cssValue(theme.labelFontSize),
    letterSpacing: sizes.codeLabelLetterSpacing,
    lineHeight: CODE_LEADING,
  },
};

// ---------------------------------------------
// 箇条書きと引用
// ---------------------------------------------

const lists = {
  "ul, ol": { paddingInlineStart: sizes.listIndent },
  ul: { listStyle: "none" },
  ol: { listStyle: "decimal" },
  "ul > li": { position: "relative" },
  "ul > li::before": {
    content: '"•"',
    position: "absolute",
    insetInlineStart: `calc(${sizes.bulletInset} - ${sizes.listIndent})`,
    color: cssValue(theme.bullet),
  },
  "ol > li::marker": { fontVariantNumeric: "tabular-nums" },
  ":is(ul, ol):has(> li > p) > li + li": { marginBlockStart: GAP },
  ".task-list-item::before": { content: "none" },
  'input[type="checkbox"]': {
    appearance: "none",
    inlineSize: TASK,
    blockSize: TASK,
    margin: "0",
    borderRadius: rem(4),
    background: "none",
    boxShadow: `inset 0 0 0 ${rem(2)} ${MUTED}`,
    font: "inherit",
    verticalAlign: sizes.taskVerticalAlign,
  },
  'input[type="checkbox"]:checked': {
    background: cssValue(theme.accent),
    boxShadow: "none",
    printColorAdjust: "exact",
  },
  'input[type="checkbox"]:checked::before': {
    content: '""',
    display: "block",
    blockSize: TASK,
    background: "white",
    clipPath: CHECK,
  },
  "ul > .task-list-item > input:first-child, ul > .task-list-item > p:first-child > input:first-child":
    {
      position: "absolute",
      insetBlockStart: rem(8),
      insetInlineStart: `calc(-1 * ${sizes.listIndent})`,
    },
  blockquote: {
    paddingInlineStart: sizes.quoteIndent,
    boxShadow: `inset ${sizes.quoteLineWidth} 0 0 ${cssValue(theme.quoteLine)}`,
    color: cssValue(theme.quoteInk),
  },
};

// ---------------------------------------------
// 表・画像・水平線
// ---------------------------------------------

const blocks = {
  table: {
    display: "block",
    inlineSize: "fit-content",
    maxInlineSize: "100%",
    overflowX: "auto",
    borderCollapse: "separate",
    borderSpacing: "0",
    borderRadius: ROUND,
    outline: `${HAIRLINE} solid ${TABLE_LINE}`,
    outlineOffset: `-${HAIRLINE}`,
    fontSize: SMALL_SIZE,
    overflowWrap: "normal",
  },
  "& > * + table, table + *": { marginBlockStart: AROUND_TABLE },
  "th, td": {
    blockSize: rem(TABLE_ROW_HEIGHT),
    padding: `0 ${sizes.cellPadding}`,
    boxShadow: `inset -${HAIRLINE} 0 0 ${TABLE_LINE}, inset 0 -${HAIRLINE} 0 ${TABLE_LINE}`,
    whiteSpace: "nowrap",
  },
  th: {
    background: cssValue(theme.tableHeadBackground),
    fontWeight: weights.tableHead,
  },
  "th:not([align])": { textAlign: "start" },
  "tr > :last-child": { boxShadow: `inset 0 -${HAIRLINE} 0 ${TABLE_LINE}` },
  "tbody > tr:last-child > td, thead:last-child > tr > th": {
    boxShadow: `inset -${HAIRLINE} 0 0 ${TABLE_LINE}`,
  },
  "tbody > tr:last-child > td:last-child, thead:last-child > tr > th:last-child":
    { boxShadow: "none" },
  figure: { paddingBlockStart: rem(FIGURE_PADDING_TOP) },
  img: {
    display: "block",
    maxInlineSize: "100%",
    blockSize: "auto",
    borderRadius: ROUND,
  },
  "img[width][height]": { maxInlineSize: sizes.figureMaxWidth },
  "img:not([width]):not([height])": { maxBlockSize: sizes.figureMaxHeight },
  figcaption: {
    color: cssValue(theme.caption),
    fontSize: SMALL_SIZE,
    lineHeight: SMALL_LEADING,
  },
  hr: { position: "relative", blockSize: LEADING, border: "0" },
  "hr::before": {
    content: '""',
    position: "absolute",
    insetBlockStart: `calc(${LEADING} / 2)`,
    insetInline: "0",
    borderBlockStart: `${HAIRLINE} solid ${LINE}`,
  },
};

// ---------------------------------------------
// 脚注
// ---------------------------------------------

const footnotes = {
  sup: {
    position: "static",
    fontSize: cssValue(theme.labelFontSize),
    lineHeight: "0",
    verticalAlign: "super",
  },
  "sup a, .data-footnote-backref": { textDecoration: "none" },
  "& > .footnotes": {
    marginBlockStart: `calc(${GAP} + ${rem(32)})`,
    paddingBlockStart: GAP,
    boxShadow: `inset 0 ${HAIRLINE} 0 ${LINE}`,
    color: MUTED,
    fontSize: SMALL_SIZE,
    lineHeight: SMALL_LEADING,
  },
  ".sr-only": {
    position: "absolute",
    inlineSize: "1px",
    blockSize: "1px",
    padding: "0",
    margin: "-1px",
    overflow: "hidden",
    clipPath: "inset(50%)",
    whiteSpace: "nowrap",
    border: "0",
  },
};

/** HTML にした本文の見た目の、selector ごとの style。 */
export const markdownStyles = {
  ...text,
  ...code,
  ...lists,
  ...blocks,
  ...footnotes,
};
