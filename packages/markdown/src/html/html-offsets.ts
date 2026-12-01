import type { Nodes } from "mdast";

import type { MarkdownDocument } from "../markdown-document";

/** 構文木の HTML のノードの、本文の中の範囲と、読んだ文字列。 */
type HtmlSpan = {
  /** 本文の文字列の中の、始まりの位置。 */
  readonly start: number;
  /** 本文の文字列の中の、終わりの位置。 */
  readonly end: number;
  /** 引用の記号や字下げを除いて読んだ、HTML の文字列。 */
  readonly value: string;
};

/** 文字列の中の1行。 */
type Line = {
  /** 文字列の中の、行の始まりの位置。 */
  readonly start: number;
  /** 文字列の中の、行の終わりの位置(改行を含まない)。 */
  readonly end: number;
  /** 文字列の中の、次の行の始まりの位置。 */
  readonly next: number;
  /** 改行を除いた、行の文字。 */
  readonly text: string;
};

/** HTML を要素にしたときの位置と、本文の中の位置の差。 */
type Shift = {
  /** 差がある範囲の、始まりの位置。 */
  readonly from: number;
  /** 差がある範囲の、終わりの位置。 */
  readonly to: number;
  /** 本文の中の位置にするために足す数。 */
  readonly by: number;
};

const LINE_ENDING = /\r\n|\n|\r/gv;

const spansIn = (node: Nodes): HtmlSpan[] => {
  if (node.type === "html") {
    const start = node.position?.start.offset;
    const end = node.position?.end.offset;

    return start === undefined || end === undefined
      ? []
      : [{ start, end, value: node.value }];
  }

  return "children" in node
    ? node.children.flatMap((child) => spansIn(child))
    : [];
};

const linesOf = (text: string): Line[] => {
  const endings = [...text.matchAll(LINE_ENDING)];

  const starts = [
    0,
    ...endings.map((ending) => ending.index + ending[0].length),
  ];

  return starts.map((start, index) => {
    const end = endings[index]?.index ?? text.length;

    return {
      start,
      end,
      next: starts[index + 1] ?? text.length + 1,
      text: text.slice(start, end),
    };
  });
};

const shiftsOf = ({ end, start, value }: HtmlSpan, source: string): Shift[] => {
  const written = linesOf(source.slice(start, end));

  return linesOf(value).flatMap((line, index) => {
    const original = written[index];

    return index === 0 ||
      original === undefined ||
      !original.text.endsWith(line.text.trimStart())
      ? []
      : [
          {
            from: start + line.start,
            to: start + line.next,
            by: original.end - line.end,
          },
        ];
  });
};

/** HTML を要素にしたときの位置を、本文の文字列の中の位置に直す関数を作る。 */
export const createOffsetMapper = ({
  source,
  tree,
}: MarkdownDocument): ((offset: number) => number) => {
  const shifts = spansIn(tree).flatMap((span) => shiftsOf(span, source));

  return (offset) =>
    offset +
    (shifts.find(({ from, to }) => from <= offset && offset < to)?.by ?? 0);
};
