import type { SyntaxNode } from "@lezer/common";

import { QUOTE_BLOCK } from "./block-quote";

/** 構文木の位置から元の行を読むための情報。 */
export type Source = {
  /** 指定した位置を含む行の始まり。 */
  readonly lineStart: (offset: number) => number;
  /** 指定した範囲の文字列。 */
  readonly text: (from: number, to: number) => string;
};

/** 本文に書かれた行。 */
type Line = {
  /** 行の始まり。 */
  readonly from: number;
  /** 改行を除いた文字列。 */
  readonly text: string;
};

type Indent = (line: Line) => number;

const BOM = "\uFEFF";
const TAB = 4;
const WHITESPACE = /^[\t ]*/v;

/** 本文先頭の BOM を飛ばし、表示桁を数え始める位置を返す。 */
export const contentLineStart = (offset: number, source: Source): number => {
  const from = source.lineStart(offset);
  return from === 0 && source.text(0, 1) === BOM ? 1 : from;
};

const nextColumn = (column: number, character: string): number =>
  character === "\t"
    ? column + TAB - (column % TAB)
    : column + character.length;

/** 行頭から数えたタブを含む文字列の表示桁。 */
const columns = (text: string): number => {
  let column = 0;

  for (const character of text) {
    column = nextColumn(column, character);
  }

  return column;
};

const atColumn = (line: string, target: number) => {
  let index = 0;
  let column = 0;

  while (column < target && index < line.length) {
    column = nextColumn(column, line.charAt(index));
    index += 1;
  }

  return { column, index };
};

/** 指定した桁までを除き、途中まで使ったタブの残りを空白として返す。 */
export const afterColumn = (line: string, target: number) => {
  const { column, index } = atColumn(line, target);

  return {
    index,
    text: " ".repeat(Math.max(0, column - target)) + line.slice(index),
  };
};

const nextContent = (line: string, base: number): number => {
  const { index } = atColumn(line, base);

  return index + (WHITESPACE.exec(line.slice(index))?.[0].length ?? 0);
};

const quoteIndent = (text: string, base: number): number => {
  const mark = nextContent(text, base);

  return text[mark] === ">"
    ? columns(text.slice(0, mark + 1)) +
        Number(text[mark + 1] === " " || text[mark + 1] === "\t")
    : base;
};

const listIndent = (mark: SyntaxNode, source: Source): Line => {
  const from = contentLineStart(mark.from, source);
  const before = source.text(from, mark.to);
  const after = source.text(mark.to, mark.to + TAB + 1);
  const space = WHITESPACE.exec(after)?.[0] ?? "";
  const padding = columns(before + space) - columns(before);

  return {
    from,
    text:
      before +
      (padding > TAB ||
      after[space.length] === "\n" ||
      after.length === space.length
        ? " "
        : space),
  };
};

const blockIndent = (node: SyntaxNode, source: Source): Indent => {
  const parent = node.parent;

  if (parent === null) {
    return () => 0;
  }

  const outer = blockIndent(parent, source);

  if (node.name === QUOTE_BLOCK) {
    return (line) => quoteIndent(line.text, outer(line));
  }

  const list = node.name === "ListItem" ? node.getChild("ListMark") : null;

  if (list !== null) {
    const opening = listIndent(list, source);
    const column = columns(opening.text);
    const width = column - outer(opening);

    return (line) => {
      const base = outer(line);
      return line.from === opening.from
        ? column
        : Math.min(
            base + width,
            columns(line.text.slice(0, nextContent(line.text, base))),
          );
    };
  }

  const footnote =
    node.name === "FootnoteDefinition" ? node.getChild("FootnoteLabel") : null;

  if (footnote !== null) {
    const opening = contentLineStart(footnote.from, source);

    return (line) => {
      const base = outer(line);

      const prefix =
        line.from === opening
          ? columns(line.text.slice(0, footnote.to - opening))
          : base;

      const content = columns(
        line.text.slice(0, nextContent(line.text, prefix)),
      );

      return line.from === opening ? content : Math.min(content, base + TAB);
    };
  }

  return outer;
};

/** 構文木上で囲んでいる引用、箇条書き、脚注が消費する行頭の桁数を返す。 */
export const containerIndent = (node: SyntaxNode, source: Source): Indent => {
  const read =
    node.parent === null ? () => 0 : blockIndent(node.parent, source);

  return (line) =>
    read(
      line.from === 0 && line.text.startsWith(BOM)
        ? { from: 1, text: line.text.slice(1) }
        : line,
    );
};

/** 引用、項目、フェンスが消費した行頭の文字数と、タブで残った桁数。 */
export const verbatimStart = (
  line: string,
  indent: readonly [number, number],
) => {
  const [base, extra] = indent;
  const limit = columns(line.slice(0, nextContent(line, base)));
  const target = Math.min(base + extra, limit);
  const { index, column } = atColumn(line, target);

  return { index, spaces: Math.max(0, column - target) };
};

/** 行内で最初の文字に達するまで、フェンスの字下げを追加で取り除く。 */
export const afterFenceIndent = (
  line: string,
  indent: readonly [number, number],
): string => {
  const { index, spaces } = verbatimStart(line, indent);
  return " ".repeat(spaces) + line.slice(index);
};

/** フェンスが、引用や項目の中身の始まりから何桁字下げされているかを返す。 */
export const fenceIndent = (node: SyntaxNode, source: Source): number => {
  if (node.name !== "FencedCode") {
    return 0;
  }

  const from = contentLineStart(node.from, source);
  const text = source.text(from, node.from);

  return Math.max(
    0,
    columns(text) - containerIndent(node, source)({ from, text }),
  );
};
