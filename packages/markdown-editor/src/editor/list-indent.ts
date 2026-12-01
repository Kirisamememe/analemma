import type {
  ChangeSpec,
  EditorState,
  Line,
  StateCommand,
} from "@codemirror/state";
import type { SyntaxNode, Tree } from "@lezer/common";

import { wholeSyntaxTree } from "./markdown-language";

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

  tree.iterate({
    from: line.from,
    to: line.to,
    enter: (node) => {
      if (node.name === "ListItem") {
        items.push(node.node);
      }
    },
  });

  return items.find((item) => item.from >= line.from) ?? items.at(-1);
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

const changeOn = (line: Line, shift: Shift): ChangeSpec[] => {
  const { column, delta } = shift;

  if (!isMoved(line, shift)) {
    return [];
  }

  if (delta > 0) {
    return [{ from: line.from + column, insert: " ".repeat(delta) }];
  }

  return INDENT.test(line.text.slice(column + delta, column))
    ? [{ from: line.from + column + delta, to: line.from + column }]
    : [];
};

const changesFor = (state: EditorState, shift: Shift): ChangeSpec[] => {
  const first = state.doc.lineAt(shift.item.from).number;
  const last = state.doc.lineAt(shift.item.to).number;

  return shift.delta === 0
    ? []
    : Array.from({ length: last - first + 1 }, (_, index) =>
        changeOn(state.doc.line(first + index), shift),
      ).flat();
};

const shiftItems =
  (
    deltaOf: (state: EditorState, item: SyntaxNode) => number,
    userEvent: string,
  ): StateCommand =>
  ({ dispatch, state }) => {
    const items = selectedItems(state);

    const changes = items.flatMap((item) =>
      changesFor(state, {
        item,
        column: columnOf(state, item),
        content: contentColumn(state, item),
        delta: deltaOf(state, item),
      }),
    );

    if (changes.length > 0) {
      dispatch(state.update({ changes, userEvent }));
    }

    return items.length > 0;
  };

/** 選択にある箇条書きの項目を、中の行と一緒に、1つ深くする。 */
export const indentListItem: StateCommand = shiftItems(deeper, "input.indent");

/** 選択にある箇条書きの項目を、中の行と一緒に、1つ浅くする。 */
export const outdentListItem: StateCommand = shiftItems(
  shallower,
  "delete.dedent",
);
