import type { SyntaxNode } from "@lezer/common";

import type { Look } from "./look";
import {
  hidden,
  lineSpan,
  lineStarts,
  type Planning,
  type Span,
  withSpace,
} from "./planning";

const HEADING = /^(?<form>ATX|Setext)Heading(?<level>[1-6])$/v;

const headingText = (node: SyntaxNode, planning: Planning): Span => {
  const underline =
    HEADING.exec(node.name)?.groups?.["form"] === "Setext"
      ? node.getChildren("HeaderMark").at(-1)
      : undefined;

  return {
    from: node.from,
    to:
      underline === undefined
        ? node.from
        : Math.max(
            node.from,
            planning.state.doc.lineAt(underline.from).from - 1,
          ),
  };
};

const headingLooks = (node: SyntaxNode, planning: Planning): Look[] => {
  const level = HEADING.exec(node.name)?.groups?.["level"] ?? "";

  return [
    ...lineStarts(planning, headingText(node, planning)).map((from): Look => ({
      kind: "line",
      from,
      name: `mde-heading mde-heading-${level}`,
    })),
    ...(planning.touches(lineSpan(planning, node))
      ? []
      : hidden(
          node
            .getChildren("HeaderMark")
            .map((mark) => withSpace(planning, mark)),
        )),
  ];
};

/** ブロックのノードから、見た目を作る。 */
export const blockLooks = (node: SyntaxNode, planning: Planning): Look[] =>
  HEADING.test(node.name) ? headingLooks(node, planning) : [];
