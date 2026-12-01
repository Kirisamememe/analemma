import type { SyntaxNode } from "@lezer/common";

import type { Look } from "./look";
import { hidden, lineSpan, type Planning, withSpace } from "./planning";

const HEADING = /^(?:ATX|Setext)Heading(?<level>[1-6])$/v;

const headingLooks = (node: SyntaxNode, planning: Planning): Look[] => {
  const level = HEADING.exec(node.name)?.groups?.["level"] ?? "";
  const lines = lineSpan(planning, node);

  return [
    {
      kind: "line",
      from: lines.from,
      name: `mde-heading mde-heading-${level}`,
    },
    ...(planning.touches(lines)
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
