import type { SyntaxNode } from "@lezer/common";

import type { Span } from "../../span";
import type { Look } from "../looks/look";
import { hidden, lineSpan, lineStarts, type Planning } from "../looks/planning";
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

  return [
    ...lineStarts(planning, node).map((from): Look => ({
      kind: "line",
      from,
      name: "mde-figure-line",
    })),
    ...(planning.touches(lineSpan(planning, node))
      ? []
      : hidden(captionSpans(node, figure))),
  ];
};
