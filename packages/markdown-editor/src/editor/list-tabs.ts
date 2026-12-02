import { countColumn, type EditorState, type Line } from "@codemirror/state";
import type { SyntaxNode } from "@lezer/common";

import { QUOTE_BLOCK } from "@analemma/markdown-parser/syntax";

import { contentDisplay, displayColumn } from "./list-items";
import { quoteBase } from "./list-quote";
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

/** 中身をそのまま残すブロックと、その中の行。 */
type Placed = {
  /** ブロック。 */
  readonly block: SyntaxNode;
  /** 行。 */
  readonly line: Line;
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
const CONTAINERS = new Set(["ListItem", QUOTE_BLOCK]);

const VERBATIM = new Set([
  "FencedCode",
  "CodeBlock",
  "HTMLBlock",
  "CommentBlock",
  "InlineCode",
]);

const TABS = /\t/gv;

const containerOf = (node: SyntaxNode | null): SyntaxNode | null =>
  node === null || CONTAINERS.has(node.name) ? node : containerOf(node.parent);

const numbersBetween = (first: number, last: number): number[] =>
  Array.from({ length: last - first + 1 }, (_, index) => first + index);

const linesIn = (state: EditorState, { from, to }: Span): Line[] =>
  numbersBetween(
    state.doc.lineAt(from).number,
    state.doc.lineAt(to).number,
  ).map((number) => state.doc.line(number));

const isClosed = ({ firstChild, lastChild }: SyntaxNode): boolean =>
  lastChild?.name === "CodeMark" &&
  lastChild.from > (firstChild?.from ?? lastChild.from);

/** 中身をそのまま残すブロックの、フェンスの行を除いた、中身の行を返す。 */
const contentLines = (state: EditorState, block: SyntaxNode): Line[] => {
  const lines = linesIn(state, block);

  return block.name === "FencedCode"
    ? lines.slice(1, isClosed(block) ? -1 : undefined)
    : lines;
};

const readStructure = (state: EditorState, span: Span): Reading => {
  const marks = new Map<number, Mark>();
  const blocks = new Map<number, SyntaxNode>();

  wholeSyntaxTree(state).iterate({
    from: state.doc.lineAt(span.from).from,
    to: state.doc.lineAt(span.to).to,
    enter: (node) => {
      if (MARKS.has(node.name)) {
        marks.set(node.from, {
          to: node.to,
          quote: node.name === "QuoteMark",
        });
      }

      if (VERBATIM.has(node.name)) {
        for (const line of contentLines(state, node.node)) {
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

/** ブロックが入っている項目や引用の、その行での、中身が始まる桁を返す。 */
const baseOf = ({ block, line }: Placed, { marks, state }: Reading): number => {
  const container = containerOf(block.parent);
  const { quoteEnd } = prefixOf(line, marks);

  if (container?.name === "ListItem") {
    const first = state.doc.lineAt(container.from);
    return (
      contentDisplay(state, container) -
      quoteBase(state, { item: container, line: first }) +
      quoteBase(state, { item: container, line })
    );
  }

  return quoteEnd === undefined ? 0 : quoteContent(line, quoteEnd);
};

/** ブロックの中身が、入っている項目や引用の中身より、どれだけ字下げして始まるかを返す。 */
const indentOf = (block: SyntaxNode, reading: Reading): number => {
  if (block.name === "CodeBlock") {
    return CODE_INDENT;
  }

  if (block.name !== "FencedCode") {
    return 0;
  }

  const opening = reading.state.doc.lineAt(block.from);

  return Math.max(
    0,
    displayColumn(reading.state, block.from) -
      baseOf({ block, line: opening }, reading),
  );
};

/** 中身をそのまま残すブロックの行で、字下げとして読まれる桁の終わりを返す。 */
const limitOf = (line: Line, reading: Reading): number => {
  const block = reading.blocks.get(line.number);

  return block === undefined
    ? Number.POSITIVE_INFINITY
    : baseOf({ block, line }, reading) + indentOf(block, reading);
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

/** 指定した範囲で、字下げのタブ文字を同じ桁数の空白にする書き換えを返す。 */
export const spacedIndentation = (
  state: EditorState,
  spans: readonly Span[],
): TabEdit[] => spans.flatMap((span) => editsIn(state, span));
