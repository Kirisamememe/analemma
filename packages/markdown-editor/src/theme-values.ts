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
export const LINKED_LINE = `var(--mde-linked-line, ${ACCENT})`;
export const LINKED_BACKGROUND = `var(--mde-linked-background, color-mix(in srgb, ${ACCENT} 16%, transparent))`;

export const MONO =
  "var(--mde-font-mono, ui-monospace, 'SF Mono', Menlo, monospace)";

export const SANS =
  "var(--mde-font, system-ui, -apple-system, 'Hiragino Sans', 'Noto Sans JP', sans-serif)";

/** 1rem が 16px のときの px の値を、rem の長さにする。 */
export const rem = (px: number): string => `${String(px / 16)}rem`;

/** 1rem が 16px のときの px の値を、今の 1rem の大きさ(px)に合わせる。 */
export const pxAt = (px: number, rootFontSize: number): number =>
  (px * rootFontSize) / 16;

export const SIZE = `var(--mde-font-size, ${rem(16)})`;
export const LEADING = `var(--mde-line-height, ${rem(32)})`;
export const MEASURE = `var(--mde-measure, ${rem(704)})`;
export const SPACE = `var(--mde-space, ${rem(4)})`;

/** 余白の単位を、整数の倍にする CSS の式を作る。 */
export const spaces = (count: number): string =>
  `calc(${SPACE} * ${String(count)})`;
