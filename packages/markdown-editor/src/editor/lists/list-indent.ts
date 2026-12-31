import { isolateHistory } from "@codemirror/commands";
import type { EditorState, Line, StateCommand } from "@codemirror/state";
import type { SyntaxNode } from "@lezer/common";

import {
  columnOf,
  contentColumn,
  contentDisplay,
  displayColumn,
  markStart,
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

/** 項目の字下げを変える向き。 */
type Direction = "deeper" | "shallower";

const PREFIX = /^[\t >]*$/v;
const INDENT = /^[\t ]+$/v;
const PARAGRAPHS = new Set(["Paragraph", "Task"]);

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

const renumbered = (
  state: EditorState,
  {
    delta,
    item,
    moved,
  }: Shift & {
    /** 同時に動く項目の始まり。 */
    readonly moved: ReadonlySet<number>;
  },
): Edit[] => {
  const previous = previousNeighbor(item);
  const before = previous?.lastChild ?? null;
  const mark = item.getChild("ListMark");

  return item.parent?.name === "OrderedList" &&
    previous !== null &&
    !moved.has(previous.from) &&
    markIndent(state, item) + delta >= contentIndent(state, previous) &&
    before !== null &&
    PARAGRAPHS.has(before.name) &&
    state.doc.lineAt(before.to).number + 1 ===
      state.doc.lineAt(item.from).number &&
    mark !== null &&
    state.sliceDoc(mark.from, mark.to - 1) !== "1"
    ? [{ from: mark.from, to: mark.to - 1, insert: "1" }]
    : [];
};

const shiftsOf = (state: EditorState, direction: Direction): Shift[] => {
  const items = selectedItems(state);
  const delta = direction === "deeper" ? deeper : shallower;
  const selected = new Set(items.map((item) => item.from));

  return items.map((item) => ({
    item,
    column: columnOf(state, markStart(item)),
    content: contentColumn(state, item),
    delta: delta(state, { item, selected }),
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
    const movingShifts = shifts.filter(({ delta }) => delta !== 0);
    const moved = new Set(movingShifts.map(({ item }) => item.from));

    const changes = movingShifts.flatMap((shift) =>
      changesFor(state, shift).concat(
        direction === "deeper" ? renumbered(state, { ...shift, moved }) : [],
      ),
    );

    if (changes.length > 0) {
      dispatch(
        written.update({
          changes: spaced.compose(
            state.changes(
              changes.toSorted((left, right) => left.from - right.from),
            ),
          ),
          annotations: isolateHistory.of("full"),
          userEvent: direction === "deeper" ? "input.indent" : "delete.dedent",
        }),
      );
    }

    return shifts.length > 0;
  };

/** 項目の、2行目からの中の行を動かす変更を作る。 */
export const bodyShift = (
  state: EditorState,
  { item, delta }: Omit<Shift, "column" | "content">,
): Edit[] => {
  const content = contentColumn(state, item);
  const first = state.doc.lineAt(item.from);

  return changesFor(state, { item, column: content, content, delta }).filter(
    ({ from }) => from > first.to,
  );
};

/** 選択範囲にある箇条書きの項目を、中の行と一緒に1段深くする。 */
export const indentListItem: StateCommand = shiftItems("deeper");

/** 選択範囲にある箇条書きの項目を、中の行と一緒に1段浅くする。 */
export const outdentListItem: StateCommand = shiftItems("shallower");
