export const INK = "var(--mde-ink, #1f2328)";
export const MUTED = "var(--mde-muted, #667085)";
export const ACCENT = "var(--mde-accent, #2f6feb)";
export const TINT = "var(--mde-tint, rgb(31 35 40 / 5%))";
export const LINE = "var(--mde-line, rgb(31 35 40 / 16%))";
export const BACKGROUND = "var(--mde-background, #ffffff)";

export const HEADING = "var(--mde-heading, inherit)";
export const LINK = `var(--mde-link, ${ACCENT})`;
export const BULLET = `var(--mde-bullet, ${MUTED})`;
export const CAPTION = `var(--mde-caption, ${MUTED})`;
export const CODE_INK = "var(--mde-code-ink, inherit)";
export const CODE_BACKGROUND = `var(--mde-code-background, ${TINT})`;
export const QUOTE_INK = `var(--mde-quote-ink, ${MUTED})`;
export const QUOTE_LINE = `var(--mde-quote-line, ${LINE})`;
export const TABLE_BORDER = `var(--mde-table-line, ${LINE})`;
export const TABLE_HEAD = `var(--mde-table-head-background, ${TINT})`;
export const CARET = `var(--mde-caret, ${INK})`;
export const LINE_NUMBER = `var(--mde-line-number, ${MUTED})`;

export const MONO =
  "var(--mde-font-mono, ui-monospace, 'SF Mono', Menlo, monospace)";

export const SANS =
  "var(--mde-font, system-ui, -apple-system, 'Hiragino Sans', 'Noto Sans JP', sans-serif)";

export const SIZE = "var(--mde-font-size, 1rem)";
export const LEADING = "var(--mde-line-height, 1.9)";
export const MEASURE = "var(--mde-measure, 44rem)";
export const SPACE = "var(--mde-space, 1rem)";

/** 値に比率を掛ける CSS の式を作る。 */
export const times = (value: string, factor: number): string =>
  `calc(${value} * ${String(factor)})`;
