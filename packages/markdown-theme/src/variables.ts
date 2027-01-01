import { rem } from "./rem";

/** 既定の値を持つ変数。 */
export type DeclaredVariable = {
  /** 変数の名前。 */
  readonly name: string;
  /** 既定の値。 */
  readonly value: string;
};

/** 既定の値を持たず、fallback を使う変数。 */
export type OptionalVariable = {
  /** 変数の名前。 */
  readonly name: string;
  /** 定義されていないときに使う変数か、親の値(`inherit`)。 */
  readonly fallback: DeclaredVariable | "inherit";
};

/** 本文の見た目の変数。 */
export type ThemeVariable = DeclaredVariable | OptionalVariable;

const declared = (name: string, value: string): DeclaredVariable => ({
  name: `--markdown-${name}`,
  value,
});

const optional = (
  name: string,
  fallback: DeclaredVariable | "inherit",
): OptionalVariable => ({ name: `--markdown-${name}`, fallback });

/** 描いた表の1行の高さ(1rem が 16px のときの px)。 */
export const TABLE_ROW_HEIGHT = 40;

/** 描いた表の、上と下の余白(1rem が 16px のときの px)。 */
export const TABLE_PADDING_BLOCK = TABLE_ROW_HEIGHT / 2;

/** 画像の上の余白(1rem が 16px のときの px)。 */
export const FIGURE_PADDING_TOP = 8;

/** 画像の高さの上限(1rem が 16px のときの px)。 */
export const FIGURE_MAX_HEIGHT = 640;

const background = declared("background", "light-dark(#ffffff, #16181b)");
const ink = declared("ink", "light-dark(#1f2328, #e4e6e8)");
const muted = declared("muted", "light-dark(#667085, #969da7)");
const accent = declared("accent", "light-dark(#2f6feb, #7fabff)");

const tint = declared(
  "tint",
  "light-dark(rgb(31 35 40 / 5%), rgb(255 255 255 / 7%))",
);

const line = declared(
  "line",
  "light-dark(rgb(31 35 40 / 16%), rgb(255 255 255 / 18%))",
);

/** 本文の見た目の変数の一覧。 */
export const markdownVariables = {
  background,
  ink,
  muted,
  accent,
  tint,
  line,
  font: declared(
    "font",
    'system-ui, -apple-system, "Hiragino Sans", "Noto Sans JP", sans-serif',
  ),
  fontMono: declared("font-mono", 'ui-monospace, "SF Mono", Menlo, monospace'),
  fontSize: declared("font-size", rem(16)),
  lineHeight: declared("line-height", rem(32)),
  measure: declared("measure", rem(640)),
  space: declared("space", rem(4)),
  h1FontSize: declared("h1-font-size", rem(28)),
  h1LineHeight: declared("h1-line-height", rem(40)),
  h2FontSize: declared("h2-font-size", rem(22)),
  h2LineHeight: declared("h2-line-height", rem(32)),
  h3FontSize: declared("h3-font-size", rem(18)),
  h3LineHeight: declared("h3-line-height", rem(28)),
  h4FontSize: declared("h4-font-size", rem(16)),
  h4LineHeight: declared("h4-line-height", rem(24)),
  codeFontSize: declared("code-font-size", rem(14)),
  codeLineHeight: declared("code-line-height", rem(21)),
  smallFontSize: declared("small-font-size", rem(14)),
  smallLineHeight: declared("small-line-height", rem(28)),
  labelFontSize: declared("label-font-size", rem(12)),
  gap: declared("gap", rem(16)),
  gapAfterHeading: declared("gap-after-heading", rem(12)),
  h2SpaceBefore: declared("h2-space-before", rem(24)),
  h3SpaceBefore: declared("h3-space-before", rem(16)),
  syntaxMark: declared("syntax-mark", "light-dark(#683994, #d5b5ff)"),
  syntaxHeading: declared("syntax-heading", "light-dark(#144997, #a0caff)"),
  syntaxEmphasis: declared("syntax-emphasis", "light-dark(#902149, #ffafcf)"),
  syntaxUrl: declared("syntax-url", "light-dark(#005c50, #76d5be)"),
  syntaxCode: declared("syntax-code", "light-dark(#813909, #ffbb84)"),
  heading: optional("heading", "inherit"),
  link: optional("link", accent),
  bullet: optional("bullet", muted),
  caption: optional("caption", muted),
  codeInk: optional("code-ink", "inherit"),
  codeBackground: optional("code-background", tint),
  quoteInk: optional("quote-ink", muted),
  quoteLine: optional("quote-line", line),
  tableLine: optional("table-line", line),
  tableHeadBackground: optional("table-head-background", tint),
} as const;
