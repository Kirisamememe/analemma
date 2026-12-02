import { countColumn, type EditorState, type Line } from "@codemirror/state";
import type { SyntaxNode, Tree } from "@lezer/common";

import { wholeSyntaxTree } from "./markdown-language";

const MAX_MARK_GAP = 4;
const TAB_WIDTH = 4;
const LISTS = new Set(["BulletList", "OrderedList"]);
const CODE_BLOCKS = new Set(["FencedCode", "CodeBlock"]);

/** 本文の位置の、行の中の位置を返す。 */
export const columnOf = (state: EditorState, position: number): number =>
  position - state.doc.lineAt(position).from;

/** 項目の記号の、本文の中の位置を返す。 */
export const markStart = (item: SyntaxNode): number =>
  (item.getChild("ListMark") ?? item).from;

/** 本文の位置の、タブを4桁と数えた、行の中の桁を返す。 */
export const displayColumn = (state: EditorState, position: number): number => {
  const line = state.doc.lineAt(position);

  return countColumn(line.text.slice(0, position - line.from), TAB_WIDTH);
};

/** 記号と同じ行の、記号から4桁までの所で始まる、項目の中身を返す。 */
const contentAfterMark = (
  state: EditorState,
  mark: SyntaxNode,
): SyntaxNode | undefined => {
  const content = mark.nextSibling;

  return content !== null &&
    content.from > mark.to &&
    content.from <= state.doc.lineAt(mark.from).to &&
    displayColumn(state, content.from) - displayColumn(state, mark.to) <=
      MAX_MARK_GAP
    ? content
    : undefined;
};

/** 項目の中身が始まる、行の中の位置を返す。 */
export const contentColumn = (state: EditorState, item: SyntaxNode): number => {
  const mark = item.getChild("ListMark") ?? item;
  const content = contentAfterMark(state, mark);

  return content === undefined
    ? columnOf(state, mark.to) + 1
    : columnOf(state, content.from);
};

/** 項目の中身が始まる、タブを4桁と数えた、行の中の桁を返す。 */
export const contentDisplay = (
  state: EditorState,
  item: SyntaxNode,
): number => {
  const mark = item.getChild("ListMark") ?? item;
  const content = contentAfterMark(state, mark);

  return content === undefined
    ? displayColumn(state, mark.to) + 1
    : displayColumn(state, content.from);
};

const itemBefore = (node: SyntaxNode | null): SyntaxNode | null =>
  node === null || node.name === "ListItem"
    ? node
    : itemBefore(node.prevSibling);

const itemAfter = (node: SyntaxNode | null): SyntaxNode | null =>
  node === null || node.name === "ListItem"
    ? node
    : itemAfter(node.nextSibling);

/** 引用の記号を飛ばして、直前にある箇条書きを返す。 */
export const listBefore = (node: SyntaxNode | null): SyntaxNode | null => {
  if (node?.name === "QuoteMark") {
    return listBefore(node.prevSibling);
  }

  return node !== null && LISTS.has(node.name) ? node : null;
};

/** 引用の記号を飛ばして、直後にある箇条書きを返す。 */
export const listAfter = (node: SyntaxNode | null): SyntaxNode | null => {
  if (node?.name === "QuoteMark") {
    return listAfter(node.nextSibling);
  }

  return node !== null && LISTS.has(node.name) ? node : null;
};

/** 項目の直前の項目を返す。 */
export const previousNeighbor = (item: SyntaxNode): SyntaxNode | null =>
  itemBefore(item.prevSibling) ??
  itemBefore(listBefore(item.parent?.prevSibling ?? null)?.lastChild ?? null);

/** 項目の直後の項目を返す。 */
export const nextNeighbor = (item: SyntaxNode): SyntaxNode | null =>
  itemAfter(item.nextSibling) ??
  itemAfter(listAfter(item.parent?.nextSibling ?? null)?.firstChild ?? null);

const selectedLines = (state: EditorState): Line[] => {
  const numbers = state.selection.ranges.flatMap((range) => {
    const first = state.doc.lineAt(range.from).number;
    const end = state.doc.lineAt(range.to);

    const last =
      range.empty || range.to > end.from ? end.number : end.number - 1;

    return Array.from(
      { length: last - first + 1 },
      (_, index) => first + index,
    );
  });

  return [...new Set(numbers)].map((number) => state.doc.line(number));
};

const itemOn = (tree: Tree, line: Line): SyntaxNode | undefined => {
  const items: SyntaxNode[] = [];
  const codes: string[] = [];

  tree.iterate({
    from: line.from,
    to: line.to,
    enter: (node) => {
      if (node.name === "ListItem") {
        items.push(node.node);
      }

      if (CODE_BLOCKS.has(node.name)) {
        codes.push(node.name);
      }
    },
  });

  return (
    items.find((item) => item.from >= line.from) ??
    (codes.length > 0 ? undefined : items.at(-1))
  );
};

/** 選択にある箇条書きの項目を、ほかの選んだ項目の中にあるものを除いて、集める。 */
export const selectedItems = (state: EditorState): SyntaxNode[] => {
  const tree = wholeSyntaxTree(state);

  const items = new Map(
    selectedLines(state)
      .flatMap((line) => itemOn(tree, line) ?? [])
      .map((item) => [item.from, item]),
  );

  return [...items.values()].filter(
    (item) =>
      ![...items.values()].some(
        (other) => other.from < item.from && other.to >= item.to,
      ),
  );
};
