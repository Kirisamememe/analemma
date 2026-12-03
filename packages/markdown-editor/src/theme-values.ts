import { cssValue, markdownVariables as theme } from "@analemma/markdown-theme";

export { rem } from "@analemma/markdown-theme";

export const INK = cssValue(theme.ink);
export const MUTED = cssValue(theme.muted);
export const ACCENT = cssValue(theme.accent);
export const TINT = cssValue(theme.tint);
export const LINE = cssValue(theme.line);
export const BACKGROUND = cssValue(theme.background);

export const HEADING = cssValue(theme.heading);
export const LINK = cssValue(theme.link);
export const BULLET = cssValue(theme.bullet);
export const CAPTION = cssValue(theme.caption);
export const CODE_INK = cssValue(theme.codeInk);
export const CODE_BACKGROUND = cssValue(theme.codeBackground);
export const QUOTE_INK = cssValue(theme.quoteInk);
export const QUOTE_LINE = cssValue(theme.quoteLine);
export const TABLE_BORDER = cssValue(theme.tableLine);
export const TABLE_HEAD = cssValue(theme.tableHeadBackground);
export const QUOTED_HEADING = `var(${theme.heading.name}, ${QUOTE_INK})`;
export const QUOTED_CODE = `var(${theme.codeInk.name}, ${QUOTE_INK})`;
export const CARET = `var(--mde-caret, ${INK})`;
export const LINE_NUMBER = `var(--mde-line-number, ${MUTED})`;
export const LINKED_LINE = `var(--mde-linked-line, ${ACCENT})`;
export const LINKED_BACKGROUND = `var(--mde-linked-background, color-mix(in srgb, ${ACCENT} 16%, transparent))`;

export const MONO = cssValue(theme.fontMono);
export const SANS = cssValue(theme.font);

/** 1rem が 16px のときの px の値を、今の 1rem の大きさ(px)に合わせる。 */
export const pxAt = (px: number, rootFontSize: number): number =>
  (px * rootFontSize) / 16;

export const SIZE = cssValue(theme.fontSize);
export const LEADING = cssValue(theme.lineHeight);
export const MEASURE = cssValue(theme.measure);
export const SPACE = cssValue(theme.space);

export const H1_SIZE = cssValue(theme.h1FontSize);
export const H1_LEADING = cssValue(theme.h1LineHeight);
export const H2_SIZE = cssValue(theme.h2FontSize);
export const H2_LEADING = cssValue(theme.h2LineHeight);
export const H3_SIZE = cssValue(theme.h3FontSize);
export const H3_LEADING = cssValue(theme.h3LineHeight);
export const H4_SIZE = cssValue(theme.h4FontSize);
export const H4_LEADING = cssValue(theme.h4LineHeight);
export const CODE_SIZE = cssValue(theme.codeFontSize);
export const CODE_LEADING = cssValue(theme.codeLineHeight);
export const SMALL_SIZE = cssValue(theme.smallFontSize);
export const SMALL_LEADING = cssValue(theme.smallLineHeight);
export const LABEL_SIZE = cssValue(theme.labelFontSize);
export const GAP = cssValue(theme.gap);
export const GAP_AFTER_HEADING = cssValue(theme.gapAfterHeading);
export const H2_SPACE_BEFORE = cssValue(theme.h2SpaceBefore);
export const H3_SPACE_BEFORE = cssValue(theme.h3SpaceBefore);

/** 余白の単位を、整数の倍にする CSS の式を作る。 */
export const spaces = (count: number): string =>
  `calc(${SPACE} * ${String(count)})`;
