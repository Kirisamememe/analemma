import type { EditorState } from "@codemirror/state";
import type { SyntaxNode } from "@lezer/common";

import { QUOTE_BLOCK } from "@analemma/markdown-parser/syntax";

import { wholeSyntaxTree } from "../../editor/markdown-language";
import { listNumbering } from "../looks/list-number";

const containers = new Set([
  "Document",
  QUOTE_BLOCK,
  "OrderedList",
  "BulletList",
  "ListItem",
]);

/** 引用か、箇条書きの続き・記号・番号。 */
type BlockLevel = "quote" | "indent" | "bullet" | number;

/** 表と画像の外側にある引用と箇条書き。 */
export type BlockContext = readonly BlockLevel[];

/** 本文と引用と箇条書きの中から、指定したブロックを集める。 */
export const blocksOf = (
  state: EditorState,
  names: ReadonlySet<string>,
): SyntaxNode[] => {
  const nodes: SyntaxNode[] = [];

  wholeSyntaxTree(state).iterate({
    enter: (cursor) => {
      if (names.has(cursor.name)) {
        nodes.push(cursor.node);
      }

      return containers.has(cursor.name);
    },
  });

  return nodes;
};

/** ブロックの親をたどり、引用と箇条書きの字下げと記号を求める。 */
export const blockContext = (
  node: SyntaxNode,
  state: EditorState,
): BlockContext | undefined => {
  const levels: BlockLevel[] = [];

  for (let parent = node.parent; parent !== null; parent = parent.parent) {
    if (!containers.has(parent.name)) {
      return undefined;
    }

    if (parent.name === QUOTE_BLOCK) {
      levels.push("quote");
    }

    if (parent.name === "ListItem") {
      const list = parent.parent;
      levels.push(
        parent.from < state.doc.lineAt(node.from).from ||
          (node.name === "Task" &&
            parent.from === node.parent?.from &&
            list?.name === "BulletList")
          ? "indent"
          : list?.name === "OrderedList"
            ? listNumbering(list, state)(parent)
            : "bullet",
      );
    }
  }

  return levels.toReversed();
};
