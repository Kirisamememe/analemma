import { rem } from "./rem";
import { spaces } from "./spaces";

/** エディタと HTML の見た目が共有する、部分ごとの大きさ。 */
export const markdownSizes = {
  listIndent: spaces(5),
  bulletInset: spaces(1),
  taskSize: rem(16),
  taskVerticalAlign: rem(-2),
  quoteIndent: spaces(4),
  lineWidth: "1px",
  quoteLineWidth: "3px",
  codePadding: spaces(4),
  codeLabelLetterSpacing: "0.02em",
  inlineCodePadding: `${rem(2)} ${rem(4)}`,
  inlineCodeRadius: rem(4),
  radius: spaces(2),
  cellPadding: spaces(4),
  linkUnderlineOffset: rem(3),
} as const;
