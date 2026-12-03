import type { SyntaxNode } from "@lezer/common";

import { QUOTE_BLOCK } from "@analemma/markdown-parser/syntax";

import type { LineLook } from "../looks/look";
import { lineStarts, type Planning } from "../looks/planning";
import { blockContext } from "./block-context";
import { blockStyle } from "./block-layout";

/** 構文木を外側からたどり、行ごとに一番内側のブロックの字下げを残す。 */
export const blockLinesFor = (planning: Planning) => {
  const lines = new Map<number, LineLook>();

  const enter = (node: SyntaxNode): void => {
    if (node.name !== QUOTE_BLOCK && node.name !== "ListItem") {
      return;
    }

    const outer = blockContext(node, planning.state);

    if (!outer) {
      return;
    }

    const { name, style } = blockStyle([
      ...outer,
      node.name === QUOTE_BLOCK ? "quote" : "indent",
    ]);

    for (const from of lineStarts(planning, node)) {
      const line = planning.state.doc.lineAt(from);

      const raw =
        name === "mde-list" && (planning.touches(line) || line.length === 0);

      lines.set(from, {
        kind: "line",
        from,
        name: raw ? "mde-list-source" : name,
        style,
      });
    }
  };

  return { enter, lines };
};
