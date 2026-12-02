import { isolateHistory } from "@codemirror/commands";
import type { EditorState, Line, StateCommand } from "@codemirror/state";
import type { SyntaxNode } from "@lezer/common";

import {
  columnOf,
  contentColumn,
  contentDisplay,
  displayColumn,
  markStart,
  nextNeighbor,
  previousNeighbor,
  selectedItems,
} from "./list-items";
import { quoteBase } from "./list-quote";
import { spacedIndentation } from "./list-tabs";

/** 本文の1か所の書き換え。 */
type Edit = {
  /** 書き換える範囲の始まり。 */
  readonly from: number;
  /** 書き換える範囲の終わり。 */
  readonly to: number;
  /** 範囲に入れる文字。 */
  readonly insert: string;
};

/** 動かす項目と、一緒に選んでいる項目。 */
type Pick = {
  /** 動かす項目。 */
  readonly item: SyntaxNode;
  /** 選んでいる項目の、初めの位置。 */
  readonly selected: ReadonlySet<number>;
};

/** 字下げを変える、箇条書きの項目。 */
type Shift = {
  /** 項目のノード。 */
  readonly item: SyntaxNode;
  /** 項目の記号がある、行の中の位置。 */
  readonly column: number;
  /** 項目の中身が始まる、行の中の位置。 */
  readonly content: number;
  /** 字下げの幅に足す値。 */
  readonly delta: number;
};

/** 動かした後に入れ子になる、隣り合う2つの項目。 */
type Nesting = {
  /** 外の項目。 */
  readonly outer: SyntaxNode;
  /** 外の項目の直後にあり、その中に入る項目。 */
  readonly inner: SyntaxNode;
};

/** 項目を動かす向き。 */
type Direction = {
  /** 字下げの幅に足す値を返す。 */
  readonly delta: (state: EditorState, pick: Pick) => number;
  /** 動かした後に入れ子になる、隣り合う2つの項目を返す。 */
  readonly nested: (state: EditorState, shift: Shift) => Nesting | undefined;
  /** 変更に付ける `userEvent`。 */
  readonly userEvent: string;
};

const PREFIX = /^[\t >]*$/v;
const INDENT = /^[\t ]+$/v;
const PARAGRAPHS = new Set(["Paragraph", "Task"]);
const INDENTED_CODE = "CodeBlock";

const baseBefore = ({ item, selected }: Pick): SyntaxNode | null => {
  const previous = previousNeighbor(item);

  return previous !== null &&
    selected.has(previous.from) &&
    previousNeighbor(previous) !== null
    ? baseBefore({ item: previous, selected })
    : previous;
};

const quoteOf = (state: EditorState, item: SyntaxNode): number =>
  quoteBase(state, { item, line: state.doc.lineAt(item.from) });

const markIndent = (state: EditorState, item: SyntaxNode): number =>
  displayColumn(state, markStart(item)) - quoteOf(state, item);

const contentIndent = (state: EditorState, item: SyntaxNode): number =>
  contentDisplay(state, item) - quoteOf(state, item);

const deeper = (state: EditorState, pick: Pick): number => {
  const base = baseBefore(pick);

  return base === null
    ? 0
    : Math.max(0, contentIndent(state, base) - markIndent(state, pick.item));
};

const shallower = (state: EditorState, { item }: Pick): number => {
  const parent = item.parent?.parent;

  return parent?.name === "ListItem"
    ? Math.min(0, markIndent(state, parent) - markIndent(state, item))
    : 0;
};

const insideAfterDeeper = (
  state: EditorState,
  { delta, item }: Shift,
): Nesting | undefined => {
  const outer = previousNeighbor(item);

  return outer !== null &&
    markIndent(state, item) + delta >= contentIndent(state, outer)
    ? { outer, inner: item }
    : undefined;
};

const insideAfterShallower = (
  state: EditorState,
  { delta, item }: Shift,
): Nesting | undefined => {
  const inner = nextNeighbor(item);

  return inner !== null &&
    markIndent(state, inner) >= contentIndent(state, item) + delta
    ? { outer: item, inner }
    : undefined;
};

const isMoved = (line: Line, { content, item }: Shift): boolean =>
  !PREFIX.test(line.text) &&
  (line.from <= item.from || PREFIX.test(line.text.slice(0, content)));

const changeOn = (line: Line, shift: Shift): Edit[] => {
  const at = line.from + shift.column;

  if (!isMoved(line, shift)) {
    return [];
  }

  if (shift.delta > 0) {
    return [{ from: at, to: at, insert: " ".repeat(shift.delta) }];
  }

  return INDENT.test(line.text.slice(shift.column + shift.delta, shift.column))
    ? [{ from: at + shift.delta, to: at, insert: "" }]
    : [];
};

const changesFor = (state: EditorState, shift: Shift): Edit[] => {
  const first = state.doc.lineAt(shift.item.from).number;
  const last = state.doc.lineAt(shift.item.to).number;
  const base = quoteOf(state, shift.item);

  return Array.from({ length: last - first + 1 }, (_, index) => {
    const line = state.doc.line(first + index);
    const offset = quoteBase(state, { item: shift.item, line }) - base;

    return changeOn(line, {
      ...shift,
      column: shift.column + offset,
      content: shift.content + offset,
    });
  }).flat();
};

const interruptsParagraph = (
  state: EditorState,
  { inner, outer }: Nesting,
): boolean => {
  const before = outer.lastChild;

  return (
    inner.parent?.name === "OrderedList" &&
    before !== null &&
    (before.name === INDENTED_CODE ||
      (PARAGRAPHS.has(before.name) &&
        state.doc.lineAt(before.to).number + 1 ===
          state.doc.lineAt(inner.from).number))
  );
};

const renumbered = (state: EditorState, item: SyntaxNode): Edit[] => {
  const mark = item.getChild("ListMark");

  return mark === null || state.sliceDoc(mark.from, mark.to - 1) === "1"
    ? []
    : [{ from: mark.from, to: mark.to - 1, insert: "1" }];
};

const shiftsOf = (state: EditorState, direction: Direction): Shift[] => {
  const items = selectedItems(state);
  const selected = new Set(items.map((item) => item.from));

  return items.map((item) => ({
    item,
    column: columnOf(state, markStart(item)),
    content: contentColumn(state, item),
    delta: direction.delta(state, { item, selected }),
  }));
};

const shiftItems =
  (direction: Direction): StateCommand =>
  ({ dispatch, state: written }) => {
    const moving = shiftsOf(written, direction)
      .filter(({ delta }) => delta !== 0)
      .map(({ item }) => item);

    const spaced = written.changes(spacedIndentation(written, moving));
    const state = written.update({ changes: spaced }).state;
    const shifts = shiftsOf(state, direction);

    const moved = new Set(
      shifts.filter(({ delta }) => delta !== 0).map(({ item }) => item.from),
    );

    const changes = shifts
      .filter(({ delta }) => delta !== 0)
      .flatMap((shift) => {
        const nested = direction.nested(state, shift);

        return changesFor(state, shift).concat(
          nested !== undefined &&
            !(moved.has(nested.outer.from) && moved.has(nested.inner.from)) &&
            interruptsParagraph(state, nested)
            ? renumbered(state, nested.inner)
            : [],
        );
      });

    if (changes.length > 0) {
      dispatch(
        written.update({
          changes: spaced.compose(
            state.changes(
              changes.toSorted((left, right) => left.from - right.from),
            ),
          ),
          annotations: isolateHistory.of("full"),
          userEvent: direction.userEvent,
        }),
      );
    }

    return shifts.length > 0;
  };

/** 選択にある箇条書きの項目を、中の行と一緒に、1つ深くする。 */
export const indentListItem: StateCommand = shiftItems({
  delta: deeper,
  nested: insideAfterDeeper,
  userEvent: "input.indent",
});

/** 選択にある箇条書きの項目を、中の行と一緒に、1つ浅くする。 */
export const outdentListItem: StateCommand = shiftItems({
  delta: shallower,
  nested: insideAfterShallower,
  userEvent: "delete.dedent",
});
