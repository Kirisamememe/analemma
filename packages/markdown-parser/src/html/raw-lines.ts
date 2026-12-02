import type { ElementContent, RootContent } from "hast";
import type { Raw } from "mdast-util-to-hast";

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

/** 本文の中の、HTML の始まり。 */
type Origin = {
  /** 行の番号。 */
  readonly line: number;
  /** 列の番号。 */
  readonly column: number;
  /** 本文の文字列の中の位置。 */
  readonly offset: number;
};

/** 読んだ HTML の1行と、本文に書かれた同じ行。 */
type LinePair = {
  /** 何行目か。 */
  readonly index: number;
  /** 引用の記号や字下げを除いて読んだ行。 */
  readonly read: Line;
  /** 本文に書かれた行。 */
  readonly written: Line | undefined;
};

const LINE_ENDING = /\r\n|\n|\r/gv;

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
      next: starts[index + 1] ?? text.length,
      text: text.slice(start, end),
    };
  });
};

const startOf = (
  { index, read, written }: LinePair,
  origin: Origin,
): Origin => {
  const line = origin.line + index;

  if (written?.text.endsWith(read.text.trimStart()) === true) {
    const column = index === 0 ? origin.column : 1;

    return {
      line,
      column: Math.max(1, column + written.text.length - read.text.length),
      offset: Math.max(0, origin.offset + written.end - read.text.length),
    };
  }

  return index === 0
    ? origin
    : { line, column: 1, offset: origin.offset + read.start };
};

const linesOfRaw = (node: Raw, source: string): Raw[] => {
  const { position, value } = node;
  const origin = position?.start;
  const offset = origin?.offset;
  const end = position?.end.offset;

  if (origin === undefined || offset === undefined || end === undefined) {
    return [node];
  }

  const written = linesOf(source.slice(offset, end));

  return linesOf(value).flatMap((read, index) => {
    const start = startOf(
      { index, read, written: written[index] },
      { line: origin.line, column: origin.column, offset },
    );

    return read.next === read.start
      ? []
      : [
          {
            type: "raw",
            value: value.slice(read.start, read.next),
            position: {
              start,
              end: {
                line: start.line,
                column: start.column + read.text.length,
                offset: start.offset + read.text.length,
              },
            },
          },
        ];
  });
};

const splitContent = (
  node: ElementContent,
  source: string,
): ElementContent[] => {
  if (node.type === "raw") {
    return linesOfRaw(node, source);
  }

  if (node.type !== "element") {
    return [node];
  }

  const children = node.children.flatMap((child) =>
    splitContent(child, source),
  );

  if (node.tagName === "pre") {
    children.unshift({ type: "text", value: "\n" });
  }

  return [{ ...node, children }];
};

/** 本文の HTML を、1行ずつに分け、本文の文字列の中の位置を付け直す。 */
export const splitRawLines = (
  children: readonly RootContent[],
  source: string,
): RootContent[] =>
  children.flatMap((child): RootContent[] =>
    child.type === "doctype" ? [child] : splitContent(child, source),
  );
