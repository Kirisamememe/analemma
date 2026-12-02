import type { EditorState, Line } from "@codemirror/state";
import type { SyntaxNode } from "@lezer/common";

import { QUOTE_BLOCK } from "@analemma/markdown-parser/syntax";

import { wholeSyntaxTree } from "../markdown-language";
import { displayColumn } from "./list-items";

/** 箇条書きの項目と、その引用の中で桁を調べる行。 */
type ItemLine = {
  /** 箇条書きの項目。 */
  readonly item: SyntaxNode;
  /** 桁を調べる行。 */
  readonly line: Line;
};

/** 項目を囲む引用の中身が、この行で始まる桁を返す。 */
export const quoteBase = (
  state: EditorState,
  { item, line }: ItemLine,
): number => {
  let depth = 0;

  for (let node = item.parent; node !== null; node = node.parent) {
    if (node.name === QUOTE_BLOCK) {
      depth += 1;
    }
  }

  if (depth === 0) {
    return 0;
  }

  let base = 0;
  wholeSyntaxTree(state).iterate({
    from: line.from,
    to: line.to,
    enter: (node) => {
      if (node.name === "QuoteMark" && depth > 0) {
        depth -= 1;
        const blank = line.text[node.to - line.from];
        base =
          displayColumn(state, node.to) +
          Number(blank === " " || blank === "\t");
      }
    },
  });

  return base;
};
