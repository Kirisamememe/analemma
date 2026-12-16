import { rem } from "./rem";
import { spaces } from "./spaces";
import { FIGURE_MAX_HEIGHT } from "./variables";

const WIDTH = "attr(width type(<number>), infinity)";
const HEIGHT = "attr(height type(<number>), 0)";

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
  figureMaxHeight: rem(FIGURE_MAX_HEIGHT),
  figureMaxWidth: `min(100%, ${rem(FIGURE_MAX_HEIGHT)} * ${WIDTH} / ${HEIGHT})`,
  linkUnderlineOffset: rem(3),
} as const;
