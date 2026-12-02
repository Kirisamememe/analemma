import { countColumn, type EditorState, type Line } from "@codemirror/state";
import type { SyntaxNode } from "@lezer/common";

import { contentDisplay, selectedItems } from "./list-items";
import { wholeSyntaxTree } from "./markdown-language";

/** 字下げのタブ文字を、空白に書き換える1か所。 */
export type TabEdit = {
  /** タブ文字の位置。 */
  readonly from: number;
  /** タブ文字の終わりの位置。 */
  readonly to: number;
  /** タブ文字の代わりに入れる空白。 */
  readonly insert: string;
};

const TAB = "\t";
const TAB_WIDTH = 4;
const LISTS = new Set(["BulletList", "OrderedList"]);

const VERBATIM = new Set([
  "FencedCode",
  "CodeBlock",
  "HTMLBlock",
  "CommentBlock",
]);

const STRUCTURE = /^(?:[\t >]|(?:[*+\-]|\d{1,9}[.\)])(?=[\t ]))*/v;
const LEADING = /^[\t >]*/v;
const TABS = /\t/gv;

const outermostList = (node: SyntaxNode): SyntaxNode | undefined =>
  (node.parent === null ? undefined : outermostList(node.parent)) ??
  (LISTS.has(node.name) ? node : undefined);

const firstList = (list: SyntaxNode): SyntaxNode =>
  list.prevSibling !== null && LISTS.has(list.prevSibling.name)
    ? firstList(list.prevSibling)
    : list;

const lastList = (list: SyntaxNode): SyntaxNode =>
  list.nextSibling !== null && LISTS.has(list.nextSibling.name)
    ? lastList(list.nextSibling)
    : list;

const itemAround = (node: SyntaxNode | null): SyntaxNode | null =>
  node === null || node.name === "ListItem" ? node : itemAround(node.parent);

const numbersBetween = (first: number, last: number): number[] =>
  Array.from({ length: last - first + 1 }, (_, index) => first + index);

const linesOf = (state: EditorState, node: SyntaxNode): number[] =>
  numbersBetween(
    state.doc.lineAt(node.from).number,
    state.doc.lineAt(node.to).number,
  );

/** 選択にある箇条書きの、一番外の箇条書きと、それに続く箇条書きの、行の番号を集める。 */
const listLines = (state: EditorState): number[] => [
  ...new Set(
    selectedItems(state).flatMap((item) => {
      const list = outermostList(item);

      return list === undefined
        ? []
        : numbersBetween(
            state.doc.lineAt(firstList(list).from).number,
            state.doc.lineAt(lastList(list).to).number,
          );
    }),
  ),
];

/** 中身をそのまま残すブロックの行ごとに、書き換えてよい桁の上限を返す。 */
const limitsOf = (state: EditorState): Map<number, number> => {
  const limits = new Map<number, number>();

  wholeSyntaxTree(state).iterate({
    enter: (node) => {
      if (!VERBATIM.has(node.name)) {
        return true;
      }

      const item = itemAround(node.node);
      const limit = item === null ? 0 : contentDisplay(state, item);

      for (const number of linesOf(state, node.node)) {
        limits.set(number, limit);
      }

      return false;
    },
  });

  return limits;
};

const editsOn = (line: Line, limit: number | undefined): TabEdit[] => {
  const pattern = limit === undefined ? STRUCTURE : LEADING;
  const prefix = pattern.exec(line.text)?.[0] ?? "";

  return [...prefix.matchAll(TABS)].flatMap(({ index }) => {
    const column = countColumn(prefix.slice(0, index), TAB_WIDTH);

    return limit === undefined || column < limit
      ? [
          {
            from: line.from + index,
            to: line.from + index + 1,
            insert: " ".repeat(TAB_WIDTH - (column % TAB_WIDTH)),
          },
        ]
      : [];
  });
};

/** 選択にある箇条書きの、字下げのタブ文字を、桁を変えずに空白にする書き換えを返す。 */
export const spacedIndentation = (state: EditorState): TabEdit[] => {
  const lines = listLines(state)
    .map((number) => state.doc.line(number))
    .filter((line) => line.text.includes(TAB));

  const limits =
    lines.length === 0 ? new Map<number, number>() : limitsOf(state);

  return lines.flatMap((line) => editsOn(line, limits.get(line.number)));
};
