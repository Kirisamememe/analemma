import type { EditorState, Line } from "@codemirror/state";

const CONTAINER_PREFIX = /^(?:[\t ]*> ?)*[\t ]*/v;

/** 選択が触れている行を、本文の順に返す。 */
export const selectedLines = (state: EditorState): Line[] => {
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

/** 行の、引用の記号と字下げの後ろの位置を返す。 */
export const contentStart = (line: Line): number =>
  line.from + (CONTAINER_PREFIX.exec(line.text)?.[0].length ?? 0);
