import type { EditorState, Line, StateCommand } from "@codemirror/state";
import type { SyntaxNode, Tree } from "@lezer/common";

import { wholeSyntaxTree } from "./markdown-language";

/** 本文の1か所の書き換え。 */
type Edit = {
  /** 書き換える範囲の始まり。 */
  readonly from: number;
  /** 書き換える範囲の終わり。 */
  readonly to: number;
  /** 範囲に入れる文字。 */
  readonly insert: string;
};

/** 入れ子になる、隣り合う2つの項目。 */
type Nesting = {
  /** 外の項目。 */
  readonly outer: SyntaxNode;
  /** 外の項目の直後にあり、その中に入る項目。 */
  readonly inner: SyntaxNode;
};

/** 項目を動かす向き。 */
type Direction = {
  /** 字下げの幅に足す値を返す。 */
  readonly delta: (state: EditorState, item: SyntaxNode) => number;
  /** 動かした後に、入れ子になる、隣り合う2つの項目を返す。 */
  readonly nested: (item: SyntaxNode) => Nesting | undefined;
  /** 変更に付ける `userEvent`。 */
  readonly userEvent: string;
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

const PREFIX = /^[\t >]*$/v;
const INDENT = /^[\t ]+$/v;
const MAX_MARK_GAP = 4;
const PARAGRAPHS = new Set(["Paragraph", "Task"]);
const CODE_BLOCKS = new Set(["FencedCode", "CodeBlock"]);

const columnOf = (state: EditorState, node: SyntaxNode): number =>
  node.from - state.doc.lineAt(node.from).from;

const contentColumn = (state: EditorState, item: SyntaxNode): number => {
  const mark = item.getChild("ListMark") ?? item;
  const content = mark.nextSibling;
  const afterMark = columnOf(state, mark) + (mark.to - mark.from) + 1;

  return content !== null &&
    content.from <= mark.to + MAX_MARK_GAP &&
    content.from > mark.to
    ? columnOf(state, content)
    : afterMark;
};

const previousItem = (node: SyntaxNode | null): SyntaxNode | null =>
  node === null || node.name === "ListItem"
    ? node
    : previousItem(node.prevSibling);

const nextItem = (node: SyntaxNode | null): SyntaxNode | null =>
  node === null || node.name === "ListItem" ? node : nextItem(node.nextSibling);

const nestingOf = (
  outer: SyntaxNode | null,
  inner: SyntaxNode | null,
): Nesting | undefined =>
  outer === null || inner === null ? undefined : { outer, inner };

const deeper = (state: EditorState, item: SyntaxNode): number => {
  const previous = previousItem(item.prevSibling);

  return previous === null
    ? 0
    : Math.max(0, contentColumn(state, previous) - columnOf(state, item));
};

const shallower = (state: EditorState, item: SyntaxNode): number => {
  const parent = item.parent?.parent;

  return parent?.name === "ListItem"
    ? Math.min(0, columnOf(state, parent) - columnOf(state, item))
    : 0;
};

const selectedLines = (state: EditorState): Line[] => {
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

const itemOn = (tree: Tree, line: Line): SyntaxNode | undefined => {
  const items: SyntaxNode[] = [];
  const codes: string[] = [];

  tree.iterate({
    from: line.from,
    to: line.to,
    enter: (node) => {
      if (node.name === "ListItem") {
        items.push(node.node);
      }

      if (CODE_BLOCKS.has(node.name)) {
        codes.push(node.name);
      }
    },
  });

  return (
    items.find((item) => item.from >= line.from) ??
    (codes.length > 0 ? undefined : items.at(-1))
  );
};

const selectedItems = (state: EditorState): SyntaxNode[] => {
  const tree = wholeSyntaxTree(state);

  const items = new Map(
    selectedLines(state)
      .flatMap((line) => itemOn(tree, line) ?? [])
      .map((item) => [item.from, item]),
  );

  return [...items.values()].filter(
    (item) =>
      ![...items.values()].some(
        (other) => other.from < item.from && other.to >= item.to,
      ),
  );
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

  return Array.from({ length: last - first + 1 }, (_, index) =>
    changeOn(state.doc.line(first + index), shift),
  ).flat();
};

const interruptsParagraph = (
  state: EditorState,
  { inner, outer }: Nesting,
): boolean => {
  const before = outer.lastChild;

  return (
    inner.parent?.name === "OrderedList" &&
    before !== null &&
    PARAGRAPHS.has(before.name) &&
    state.doc.lineAt(before.to).number + 1 ===
      state.doc.lineAt(inner.from).number
  );
};

const renumbered = (state: EditorState, item: SyntaxNode): Edit[] => {
  const mark = item.getChild("ListMark");

  return mark === null || state.sliceDoc(mark.from, mark.to - 1) === "1"
    ? []
    : [{ from: mark.from, to: mark.to - 1, insert: "1" }];
};

const shiftItems =
  (direction: Direction): StateCommand =>
  ({ dispatch, state }) => {
    const items = selectedItems(state);

    const moved = new Set(
      items
        .filter((item) => direction.delta(state, item) !== 0)
        .map((item) => item.from),
    );

    const changes = items.flatMap((item) => {
      const delta = direction.delta(state, item);
      const nested = direction.nested(item);

      if (delta === 0) {
        return [];
      }

      return [
        ...changesFor(state, {
          item,
          column: columnOf(state, item),
          content: contentColumn(state, item),
          delta,
        }),
        ...(nested !== undefined &&
        !(moved.has(nested.outer.from) && moved.has(nested.inner.from)) &&
        interruptsParagraph(state, nested)
          ? renumbered(state, nested.inner)
          : []),
      ];
    });

    if (changes.length > 0) {
      dispatch(
        state.update({
          changes: changes.toSorted((left, right) => left.from - right.from),
          userEvent: direction.userEvent,
        }),
      );
    }

    return items.length > 0;
  };

/** 選択にある箇条書きの項目を、中の行と一緒に、1つ深くする。 */
export const indentListItem: StateCommand = shiftItems({
  delta: deeper,
  nested: (item) => nestingOf(previousItem(item.prevSibling), item),
  userEvent: "input.indent",
});

/** 選択にある箇条書きの項目を、中の行と一緒に、1つ浅くする。 */
export const outdentListItem: StateCommand = shiftItems({
  delta: shallower,
  nested: (item) => nestingOf(item, nextItem(item.nextSibling)),
  userEvent: "delete.dedent",
});
