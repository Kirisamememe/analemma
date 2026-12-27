import type { Element, ElementContent, RootContent } from "hast";

/** 本文に書いた HTML の1行。 */
type RawLine = {
  /** 本文の文字列の中の、行の始まりの位置。 */
  readonly start: number;
  /** 本文の文字列の中の、行の終わりの位置(改行を含まない)。 */
  readonly end: number;
  /** 読んだ行の文字(行の終わりの改行を含む)。 */
  readonly value: string;
  /** 次の行が、同じ HTML の続きか。 */
  readonly continued: boolean;
};

/** 本文の文字列の中の範囲。 */
export type WrittenRange = {
  /** 範囲の始まりの位置。 */
  readonly start: number;
  /** 範囲の終わりの位置。 */
  readonly end: number;
};

/** 本文に書いたものの、本文の文字列の中の位置。 */
export type WrittenRanges = {
  /** 本文に書いた HTML の行。 */
  readonly lines: readonly RawLine[];
  /** Markdown の記法から作った要素の、終わりの位置。 */
  readonly ends: ReadonlyMap<string, number>;
};

/** 位置を確かめる要素。 */
type Opening = {
  /** 要素の名前。 */
  readonly tagName: string;
  /** 本文の文字列の中の、要素の始まりの位置。 */
  readonly start: number;
};

/** 開始タグを読み進めた所。 */
type Reading = {
  /** 何番目の行か。 */
  readonly index: number;
  /** 行の中の、読み始める位置。 */
  readonly from: number;
  /** これから読む文字の数。 */
  readonly length: number;
};

const START_TAG = /^<(?:=\s*(?:"[^"]*"|'[^']*'|[^\s>]*)|[^=>])*>/v;
const AFTER_NAME = /^[\s\/>]/v;

const keyOf = (start: number, tagName: string): string =>
  `${String(start)}:${tagName}`;

const linesIn = (children: readonly ElementContent[]): RawLine[] =>
  children.flatMap((child, index): RawLine[] => {
    if (child.type === "element") {
      return linesIn(child.children);
    }

    if (child.type !== "raw") {
      return [];
    }

    const start = child.position?.start.offset;
    const end = child.position?.end.offset;

    return start === undefined || end === undefined
      ? []
      : [
          {
            start,
            end,
            value: child.value,
            continued: children[index + 1]?.type === "raw",
          },
        ];
  });

const endsIn = (children: readonly ElementContent[]): [string, number][] =>
  children.flatMap((child): [string, number][] => {
    if (child.type !== "element") {
      return [];
    }

    const start = child.position?.start.offset;
    const end = child.position?.end.offset;
    const inner = endsIn(child.children);

    return start === undefined || end === undefined
      ? inner
      : [[keyOf(start, child.tagName), end], ...inner];
  });

const contentOf = (children: readonly RootContent[]): ElementContent[] =>
  children.flatMap((child) => (child.type === "doctype" ? [] : [child]));

/** HTML を要素にする前の構文木から、本文に書いたものの位置を集める。 */
export const writtenRangesOf = (
  children: readonly RootContent[],
): WrittenRanges => {
  const content = contentOf(children);

  return {
    lines: linesIn(content),
    ends: new Map(endsIn(content).toReversed()),
  };
};

const textFrom = (
  lines: readonly RawLine[],
  { from, index }: Reading,
): string => {
  const line = lines[index];

  if (line === undefined) {
    return "";
  }

  const rest = line.continued
    ? textFrom(lines, { index: index + 1, from: 0, length: 0 })
    : "";

  return `${line.value.slice(from)}${rest}`;
};

const offsetAfter = (
  lines: readonly RawLine[],
  { from, index, length }: Reading,
): number | undefined => {
  const line = lines[index];

  if (line === undefined) {
    return undefined;
  }

  const available = line.value.length - from;

  return length <= available
    ? line.start + from + length
    : offsetAfter(lines, {
        index: index + 1,
        from: 0,
        length: length - available,
      });
};

const startTagEnd = (
  lines: readonly RawLine[],
  { start, tagName }: Opening,
): number | undefined => {
  const index = lines.findIndex(
    (line) => line.start <= start && start < line.end,
  );

  const from = start - (lines[index]?.start ?? start);
  const text = textFrom(lines, { index, from, length: 0 });
  const tag = START_TAG.exec(text)?.[0];

  return tag === undefined ||
    text.slice(1, 1 + tagName.length).toLowerCase() !== tagName.toLowerCase() ||
    !AFTER_NAME.test(text.slice(1 + tagName.length))
    ? undefined
    : offsetAfter(lines, { index, from, length: tag.length });
};

/** 要素の誤りを指す範囲を返す。 */
export const writtenRangeOf = (
  element: Element,
  { ends, lines }: WrittenRanges,
): WrittenRange | undefined => {
  const start = element.position?.start.offset;
  const end = element.position?.end.offset;

  if (start === undefined || end === undefined) {
    return undefined;
  }

  return {
    start,
    end:
      startTagEnd(lines, { start, tagName: element.tagName }) ??
      ends.get(keyOf(start, element.tagName)) ??
      Math.max(start, end),
  };
};
