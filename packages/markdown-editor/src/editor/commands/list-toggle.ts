import { isolateHistory } from "@codemirror/commands";
import {
  type ChangeSpec,
  EditorSelection,
  type EditorState,
  type Line,
  type TransactionSpec,
} from "@codemirror/state";
import type { SyntaxNode, Tree } from "@lezer/common";

import type { Span } from "../../wysiwyg/looks/planning";
import { wholeSyntaxTree } from "../markdown-language";

/** 切り替える項目の種類。 */
export type ListKind = "bullet" | "ordered" | "task";

type Row =
  | {
      /** 箇条書きの項目の行。 */
      readonly _tag: "Item";
      /** 項目の種類。 */
      readonly kind: ListKind;
      /** 記号(と、タスクの印と後ろの空白)の範囲。 */
      readonly span: Span;
    }
  | {
      /** 項目になっていない行。 */
      readonly _tag: "Plain";
      /** 記号を入れる位置。 */
      readonly at: number;
    };

type Found = {
  /** 行にある、最初の項目の記号。 */
  mark: SyntaxNode | undefined;
  /** 行が、コードや表の中か。 */
  isBlocked: boolean;
  /** 行が、前の行から続く項目の中か。 */
  isContinued: boolean;
};

const OPAQUE = new Set([
  "FencedCode",
  "CodeBlock",
  "HTMLBlock",
  "CommentBlock",
  "Table",
]);

const PREFIX = /^(?:[\t ]*> ?)*[\t ]*/v;

const selectedLines = ({ doc, selection }: EditorState): Line[] => {
  const { from, to } = selection.main;
  const end = to > from && doc.lineAt(to).from === to ? to - 1 : to;
  const first = doc.lineAt(from).number;
  const last = doc.lineAt(end).number;

  return Array.from({ length: last - first + 1 }, (_, index) =>
    doc.line(first + index),
  );
};

const kindOf = (item: SyntaxNode): ListKind => {
  if (item.parent?.name === "OrderedList") {
    return "ordered";
  }

  return item.getChild("Task") === null ? "bullet" : "task";
};

type Target = {
  /** 項目の記号。 */
  readonly mark: SyntaxNode;
  /** 記号のある行。 */
  readonly line: Line;
};

const itemRow = (
  state: EditorState,
  { mark, line }: Target,
): Row | undefined => {
  const { parent: item } = mark;

  if (item === null) {
    return undefined;
  }

  const end = item.getChild("Task")?.getChild("TaskMarker")?.to ?? mark.to;
  const gap = /^[\t ]*/v.exec(state.sliceDoc(end, line.to))?.[0].length ?? 0;

  return {
    _tag: "Item",
    kind: kindOf(item),
    span: { from: mark.from, to: end + gap },
  };
};

type Context = {
  /** 切り替える前の状態。 */
  readonly state: EditorState;
  /** 本文の構文木。 */
  readonly tree: Tree;
};

const rowOf = ({ state, tree }: Context, line: Line): Row | undefined => {
  const at = line.from + (PREFIX.exec(line.text)?.[0].length ?? 0);

  const found: Found = {
    mark: undefined,
    isBlocked: false,
    isContinued: false,
  };

  tree.iterate({
    from: line.from,
    to: line.to,
    enter: ({ name, from, to, node }) => {
      found.isBlocked ||= OPAQUE.has(name) && from <= at && at < to;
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
    return itemRow(state, { mark: found.mark, line });
  }

  return found.isContinued ? undefined : { _tag: "Plain", at };
};

const markerOf = (kind: ListKind, count: number): string => {
  if (kind === "ordered") {
    return `${count}. `;
  }

  return kind === "task" ? "- [ ] " : "- ";
};

const changesOf = (rows: readonly Row[], kind: ListKind): ChangeSpec[] => {
  const isRemoving = rows.every(
    (row) => row._tag === "Item" && row.kind === kind,
  );

  let count = 0;

  return rows.flatMap((row): ChangeSpec[] => {
    if (row._tag === "Item" && isRemoving) {
      return [{ ...row.span, insert: "" }];
    }

    if (row._tag === "Item" && row.kind === kind) {
      return [];
    }

    count += 1;

    return row._tag === "Item"
      ? [{ ...row.span, insert: markerOf(kind, count) }]
      : [{ from: row.at, insert: markerOf(kind, count) }];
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

  const set = state.changes(changesOf(rows, kind));
  const { anchor, head } = state.selection.main;

  return {
    changes: set,
    selection: EditorSelection.single(
      set.mapPos(anchor, 1),
      set.mapPos(head, 1),
    ),
    annotations: isolateHistory.of("full"),
    scrollIntoView: true,
    userEvent: "input",
  };
};
