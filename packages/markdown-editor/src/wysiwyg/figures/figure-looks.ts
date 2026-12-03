import type { SyntaxNode } from "@lezer/common";

import { quoteStyle } from "../blocks/quote-style";
import type { Look } from "../looks/look";
import {
  hidden,
  lineSpan,
  lineStarts,
  type Planning,
  type Span,
} from "../looks/planning";
import { figureOf } from "./figure-plan";

const captionSpans = (node: SyntaxNode, image: Span): Span[] => {
  const label = node.getChild("DirectiveLabel");

  return label === null
    ? [image]
    : [
        { from: node.from, to: label.from + 1 },
        { from: label.to - 1, to: node.to },
      ];
};

/** 行の上に画像を描く記法の行に、見た目を作る。 */
export const figureLooks = (node: SyntaxNode, planning: Planning): Look[] => {
  const figure = figureOf(node, planning);

  if (figure === undefined) {
    return [];
  }

  const style = quoteStyle(figure.context);

  return [
    ...lineStarts(planning, node).map((from): Look => ({
      kind: "line",
      from,
      name: "mde-figure-line",
      style,
    })),
    ...(planning.touches(lineSpan(planning, node))
      ? []
      : hidden(captionSpans(node, figure))),
  ];
};
