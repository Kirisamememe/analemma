import { countColumn, type EditorState, type Line } from "@codemirror/state";
import type { SyntaxNode } from "@lezer/common";

import { containerIndent, fenceIndent } from "@analemma/markdown-parser/syntax";

import { LITERAL_BLOCKS, wholeSyntaxTree } from "../markdown-language";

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

/** 箇条書きの範囲から読んだ、字下げの手がかり。 */
type Reading = {
  /** 引用と箇条書きの記号の、始まりの位置から引く終わりの位置。 */
  readonly marks: ReadonlyMap<number, number>;
  /** 中身をそのまま残すブロックの行番号から引く、字下げの終わりの桁。 */
  readonly limits: ReadonlyMap<number, number>;
};

const TAB = "\t";
const TAB_WIDTH = 4;
const BLANKS = new Set([" ", TAB]);
const MARKS = new Set(["ListMark", "QuoteMark"]);

const VERBATIM: ReadonlySet<string> = new Set([
  ...LITERAL_BLOCKS,
  "InlineCode",
]);

const TABS = /\t/gv;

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
  const marks = new Map<number, number>();
  const limits = new Map<number, number>();

  const source = {
    text: (from: number, to: number) => state.sliceDoc(from, to),
    lineStart: (pos: number) => state.doc.lineAt(pos).from,
  };

  wholeSyntaxTree(state).iterate({
    from: state.doc.lineAt(span.from).from,
    to: state.doc.lineAt(span.to).to,
    enter: (node) => {
      if (MARKS.has(node.name)) {
        marks.set(node.from, node.to);
      }

      if (VERBATIM.has(node.name)) {
        const indent = containerIndent(node.node, source);
        const fence = fenceIndent(node.node, source);

        for (const line of contentLines(state, node.node)) {
          limits.set(line.number, indent(line) + fence);
        }
      }
    },
  });

  return { marks, limits };
};

const prefixEnd = (line: Line, marks: ReadonlyMap<number, number>): number => {
  let end = 0;

  for (;;) {
    const mark = marks.get(line.from + end);

    if (mark !== undefined) {
      end = mark - line.from;
    } else if (BLANKS.has(line.text[end] ?? "")) {
      end += 1;
    } else {
      return end;
    }
  }
};

const columnAt = (line: Line, index: number): number =>
  countColumn(line.text.slice(0, index), TAB_WIDTH);

const editsOn = (line: Line, reading: Reading): TabEdit[] => {
  const limit = reading.limits.get(line.number) ?? Number.POSITIVE_INFINITY;
  const end = prefixEnd(line, reading.marks);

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
