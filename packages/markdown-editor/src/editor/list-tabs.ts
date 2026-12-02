import { countColumn, type EditorState, type Line } from "@codemirror/state";
import type { SyntaxNode } from "@lezer/common";

import {
  contentDisplay,
  displayColumn,
  listAfter,
  listBefore,
  selectedItems,
} from "./list-items";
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

/** 本文の中の範囲。 */
type Span = {
  /** 始まり。 */
  readonly from: number;
  /** 終わり。 */
  readonly to: number;
};

/** 引用か、箇条書きの記号。 */
type Mark = {
  /** 記号の終わりの位置。 */
  readonly to: number;
  /** 引用の記号か。 */
  readonly quote: boolean;
};

/** 箇条書きの範囲から読んだ、字下げの手がかり。 */
type Reading = {
  /** エディタの状態。 */
  readonly state: EditorState;
  /** 記号の始まりの位置ごとの、記号。 */
  readonly marks: ReadonlyMap<number, Mark>;
  /** 行の番号ごとの、中身をそのまま残すブロック。 */
  readonly blocks: ReadonlyMap<number, SyntaxNode>;
};

/** 行の初めの、字下げと記号が続く部分。 */
type Prefix = {
  /** 字下げと記号が終わる、行の中の位置。 */
  readonly end: number;
  /** 最後の引用の記号の終わりの、行の中の位置。 */
  readonly quoteEnd: number | undefined;
};

const TAB = "\t";
const TAB_WIDTH = 4;
const CODE_INDENT = 4;
const BLANKS = new Set([" ", TAB]);
const MARKS = new Set(["ListMark", "QuoteMark"]);
const CONTAINERS = new Set(["ListItem", "Blockquote"]);
const LISTS = new Set(["BulletList", "OrderedList"]);

const VERBATIM = new Set([
  "FencedCode",
  "CodeBlock",
  "HTMLBlock",
  "CommentBlock",
]);

const TABS = /\t/gv;

const outermostList = (node: SyntaxNode): SyntaxNode | undefined =>
  (node.parent === null ? undefined : outermostList(node.parent)) ??
  (LISTS.has(node.name) ? node : undefined);

const firstList = (list: SyntaxNode): SyntaxNode => {
  const before = listBefore(list.prevSibling);

  return before === null ? list : firstList(before);
};

const lastList = (list: SyntaxNode): SyntaxNode => {
  const after = listAfter(list.nextSibling);

  return after === null ? list : lastList(after);
};

const containerOf = (node: SyntaxNode | null): SyntaxNode | null =>
  node === null || CONTAINERS.has(node.name) ? node : containerOf(node.parent);

const numbersBetween = (first: number, last: number): number[] =>
  Array.from({ length: last - first + 1 }, (_, index) => first + index);

const linesIn = (state: EditorState, { from, to }: Span): Line[] =>
  numbersBetween(
    state.doc.lineAt(from).number,
    state.doc.lineAt(to).number,
  ).map((number) => state.doc.line(number));

/** 選択にある項目の、一番外の箇条書きと、それに続く箇条書きの範囲を集める。 */
const listSpans = (state: EditorState): Span[] => {
  const spans = selectedItems(state).flatMap((item): Span[] => {
    const list = outermostList(item);

    return list === undefined
      ? []
      : [{ from: firstList(list).from, to: lastList(list).to }];
  });

  return [...new Map(spans.map((span) => [span.from, span])).values()];
};

const readStructure = (state: EditorState, span: Span): Reading => {
  const marks = new Map<number, Mark>();
  const blocks = new Map<number, SyntaxNode>();

  wholeSyntaxTree(state).iterate({
    from: span.from,
    to: span.to,
    enter: (node) => {
      if (MARKS.has(node.name)) {
        marks.set(node.from, {
          to: node.to,
          quote: node.name === "QuoteMark",
        });
      }

      if (VERBATIM.has(node.name)) {
        for (const line of linesIn(state, node)) {
          blocks.set(line.number, node.node);
        }
      }
    },
  });

  return { state, marks, blocks };
};

const prefixOf = (line: Line, marks: ReadonlyMap<number, Mark>): Prefix => {
  let end = 0;
  let quoteEnd: number | undefined;

  for (;;) {
    const mark = marks.get(line.from + end);

    if (mark !== undefined) {
      end = mark.to - line.from;
      quoteEnd = mark.quote ? end : quoteEnd;
    } else if (BLANKS.has(line.text[end] ?? "")) {
      end += 1;
    } else {
      return { end, quoteEnd };
    }
  }
};

const columnAt = (line: Line, index: number): number =>
  countColumn(line.text.slice(0, index), TAB_WIDTH);

/** 引用の中身が始まる桁を、その行の、最後の引用の記号から求める。 */
const quoteContent = (line: Line, quoteEnd: number): number =>
  columnAt(line, quoteEnd) + (BLANKS.has(line.text[quoteEnd] ?? "") ? 1 : 0);

/** 中身をそのまま残すブロックの行で、字下げとして読まれる桁の終わりを返す。 */
const limitOf = (line: Line, { blocks, marks, state }: Reading): number => {
  const block = blocks.get(line.number);

  if (block === undefined) {
    return Number.POSITIVE_INFINITY;
  }

  if (block.name === "FencedCode") {
    return displayColumn(state, block.from);
  }

  const container = containerOf(block.parent);
  const { quoteEnd } = prefixOf(line, marks);

  const base =
    container?.name === "ListItem"
      ? contentDisplay(state, container)
      : quoteEnd === undefined
        ? 0
        : quoteContent(line, quoteEnd);

  return block.name === "CodeBlock" ? base + CODE_INDENT : base;
};

const editsOn = (line: Line, reading: Reading): TabEdit[] => {
  const limit = limitOf(line, reading);
  const { end } = prefixOf(line, reading.marks);

  return [...line.text.slice(0, end).matchAll(TABS)].flatMap(({ index }) => {
    const column = columnAt(line, index);

    return column < limit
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

const editsIn = (state: EditorState, span: Span): TabEdit[] => {
  const lines = linesIn(state, span).filter((line) => line.text.includes(TAB));

  if (lines.length === 0) {
    return [];
  }

  const reading = readStructure(state, span);

  return lines.flatMap((line) => editsOn(line, reading));
};

/** 選択にある箇条書きの、字下げのタブ文字を、桁を変えずに空白にする書き換えを返す。 */
export const spacedIndentation = (state: EditorState): TabEdit[] =>
  listSpans(state).flatMap((span) => editsIn(state, span));
