import type {
  ChangeSpec,
  EditorState,
  Line,
  TransactionSpec,
} from "@codemirror/state";
import type { SyntaxNode, Tree } from "@lezer/common";

import type { Span } from "../../wysiwyg/looks/planning";
import { bodyShift } from "../lists/list-indent";
import { columnOf, contentColumn, markStart } from "../lists/list-items";
import { wholeSyntaxTree } from "../markdown-language";
import { contentStart, selectedLines } from "../selected-lines";
import { commandSpec, mappedSelection, WHOLE_BLOCKS } from "./command-spec";

/** 切り替える項目の種類。 */
export type ListKind = "bullet" | "ordered" | "task";

type ItemRow = {
  /** 箇条書きの項目の行。 */
  readonly _tag: "Item";
  /** 項目のノード。 */
  readonly item: SyntaxNode;
  /** 項目の種類。 */
  readonly kind: ListKind;
  /** 記号(と、タスクの印と後ろの空白)の範囲。 */
  readonly span: Span;
  /** 項目の入れ子の深さ。 */
  readonly depth: number;
};

type PlainRow = {
  /** 項目になっていない行。 */
  readonly _tag: "Plain";
  /** 記号を入れる位置。 */
  readonly at: number;
  /** 項目の入れ子の深さ。 */
  readonly depth: 0;
};

type Row = ItemRow | PlainRow;

type Context = {
  /** 切り替える前の状態。 */
  readonly state: EditorState;
  /** 本文の構文木。 */
  readonly tree: Tree;
};

type Toggle = {
  /** 切り替える前の状態。 */
  readonly state: EditorState;
  /** 切り替える先の種類。 */
  readonly kind: ListKind;
};

type Replacement = {
  /** 記号を置き換える項目の行。 */
  readonly row: ItemRow;
  /** 新しい記号。 */
  readonly marker: string;
};

type Found = {
  /** 行にある、最初の項目の記号。 */
  mark: SyntaxNode | undefined;
  /** 行が、コードや表の中か。 */
  isBlocked: boolean;
  /** 行が、前の行から続く項目の中か。 */
  isContinued: boolean;
};

const BULLET = "- ";

const kindOf = (item: SyntaxNode): ListKind => {
  if (item.parent?.name === "OrderedList") {
    return "ordered";
  }

  return item.getChild("Task") === null ? "bullet" : "task";
};

const depthOf = (node: SyntaxNode | null): number =>
  node === null ? 0 : depthOf(node.parent) + (node.name === "ListItem" ? 1 : 0);

const itemRow = (state: EditorState, mark: SyntaxNode): Row | undefined => {
  const { parent: item } = mark;

  if (item === null) {
    return undefined;
  }

  const line = state.doc.lineAt(mark.from);
  const end = item.getChild("Task")?.getChild("TaskMarker")?.to ?? mark.to;
  const gap = /^[\t ]*/v.exec(state.sliceDoc(end, line.to))?.[0].length ?? 0;

  return {
    _tag: "Item",
    item,
    kind: kindOf(item),
    span: { from: mark.from, to: end + gap },
    depth: depthOf(item.parent),
  };
};

const rowOf = ({ state, tree }: Context, line: Line): Row | undefined => {
  const at = contentStart(line);

  const found: Found = {
    mark: undefined,
    isBlocked: false,
    isContinued: false,
  };

  tree.iterate({
    from: line.from,
    to: line.to,
    enter: ({ name, from, to, node }) => {
      found.isBlocked ||= WHOLE_BLOCKS.has(name) && from <= at && at < to;
      found.isContinued ||= name === "ListItem" && from < line.from;

      if (
        name === "ListMark" &&
        found.mark === undefined &&
        from >= line.from
      ) {
        found.mark = node;
      }
    },
  });

  if (found.isBlocked) {
    return undefined;
  }

  if (found.mark !== undefined) {
    return itemRow(state, found.mark);
  }

  return found.isContinued ? undefined : { _tag: "Plain", at, depth: 0 };
};

const markerOf = (kind: ListKind, count: number): string => {
  if (kind === "ordered") {
    return `${count}. `;
  }

  return kind === "task" ? `${BULLET}[ ] ` : BULLET;
};

const contentOffset = (kind: ListKind, marker: string): number =>
  kind === "task" ? BULLET.length : marker.length;

const replaced = (
  { state, kind }: Toggle,
  { row: { item, span }, marker }: Replacement,
): ChangeSpec[] => {
  const offset = contentColumn(state, item) - columnOf(state, markStart(item));
  const delta = contentOffset(kind, marker) - offset;

  return [...bodyShift(state, { item, delta }), { ...span, insert: marker }];
};

const changesOf = (toggle: Toggle, rows: readonly Row[]): ChangeSpec[] => {
  const { kind } = toggle;

  const isRemoving = rows.every(
    (row) => row._tag === "Item" && row.kind === kind,
  );

  if (isRemoving) {
    return rows.flatMap((row) =>
      row._tag === "Item" ? [{ ...row.span, insert: "" }] : [],
    );
  }

  const counts: number[] = [];

  return rows.flatMap((row): ChangeSpec[] => {
    counts.splice(row.depth + 1);

    const count = (counts[row.depth] ?? 0) + 1;
    const marker = markerOf(kind, count);

    counts[row.depth] = count;

    if (row._tag === "Plain") {
      return [{ from: row.at, insert: marker }];
    }

    return row.kind === kind ? [] : replaced(toggle, { row, marker });
  });
};

/** 選んだ行を、指定した種類の項目にするか、すべてがその項目なら記号を外す変更を作る。 */
export const listToggle = (
  state: EditorState,
  kind: ListKind,
): TransactionSpec | null => {
  const tree = wholeSyntaxTree(state);

  const rows = selectedLines(state).flatMap((line) =>
    line.text.trim() === "" ? [] : (rowOf({ state, tree }, line) ?? []),
  );

  if (rows.length === 0) {
    return null;
  }

  const set = state.changes(changesOf({ state, kind }, rows));

  return commandSpec({ changes: set, selection: mappedSelection(state, set) });
};
