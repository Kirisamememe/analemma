import { cssValue } from "./css-value";
import { rem } from "./rem";
import { type DeclaredVariable, markdownVariables as theme } from "./variables";

const smaller = (size: DeclaredVariable, px: number): string =>
  `calc(${cssValue(size)} - ${rem(px)})`;

/** 見出しと、表と画像のキャプションの中の、インラインコードの文字の大きさ。 */
export const inlineCodeFontSizes = {
  h1: smaller(theme.h1FontSize, 2),
  h2: smaller(theme.h2FontSize, 2),
  h3: smaller(theme.h3FontSize, 2),
  h4: smaller(theme.h4FontSize, 2),
  small: smaller(theme.smallFontSize, 1),
} as const;
