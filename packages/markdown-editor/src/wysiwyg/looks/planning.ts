import type { EditorState } from "@codemirror/state";

import type { Definitions } from "@analemma/markdown-parser/syntax";

import type { DirectiveDrawing } from "../figures/directive-drawings";
import type { Look } from "./look";

/** 本文の中の範囲。 */
export type Span = {
  /** 範囲の始まり。 */
  readonly from: number;
  /** 範囲の終わり。 */
  readonly to: number;
};

/** 見た目を作っている途中で使うもの。 */
export type Planning = {
  /** エディタの状態。 */
  readonly state: EditorState;
  /** 見た目を作る範囲。 */
  readonly range: Span;
  /** 本文に書いてある、定義の名前。 */
  readonly definitions: Definitions;
  /** directive の描き方の一覧。 */
  readonly drawings: readonly DirectiveDrawing[];
  /** 選択が、範囲に触れているか。 */
  readonly touches: (span: Span) => boolean;
};

/** 選択が、範囲に触れているかを答える関数を作る。 */
export const selectionTouches =
  (state: EditorState, isFocused: boolean) =>
  ({ from, to }: Span): boolean =>
    isFocused &&
    state.selection.ranges.some(
      (selected) => selected.from <= to && selected.to >= from,
    );

/** 範囲を、行の初めから行の終わりまでに広げる。 */
export const lineSpan = ({ state }: Planning, { from, to }: Span): Span => ({
  from: state.doc.lineAt(from).from,
  to: state.doc.lineAt(to).to,
});

/** 範囲を隠す見た目を作る。 */
export const hidden = (spans: readonly Span[]): Look[] =>
  spans
    .filter(({ from, to }) => to > from)
    .map(({ from, to }) => ({ kind: "hide", from, to }));

/** 範囲を、直後の空白1つまで広げる。 */
export const withSpace = ({ state }: Planning, { from, to }: Span): Span => ({
  from,
  to: state.sliceDoc(to, to + 1) === " " ? to + 1 : to,
});

/** 範囲の中の、見た目を作る範囲に入っている行の、初めの位置を並べる。 */
export const lineStarts = (
  { range, state }: Planning,
  { from, to }: Span,
): number[] => {
  const first = state.doc.lineAt(Math.max(from, range.from)).number;
  const last = state.doc.lineAt(Math.min(to, range.to)).number;

  return Array.from(
    { length: Math.max(0, last - first + 1) },
    (_, index) => state.doc.line(first + index).from,
  );
};
