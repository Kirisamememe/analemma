import { isolateHistory } from "@codemirror/commands";
import {
  type ChangeSpec,
  EditorSelection,
  type EditorState,
  type TransactionSpec,
} from "@codemirror/state";
import type { SyntaxNode, Tree } from "@lezer/common";

import type { Span } from "../../wysiwyg/looks/planning";
import { wholeSyntaxTree } from "../markdown-language";

/** 行内の書式。 */
export type InlineMark = "strong" | "emphasis" | "strikethrough" | "code";

type Mark = {
  /** 書式の範囲を表す構文木のノード。 */
  readonly node: string;
  /** 書式の記号。 */
  readonly marker: string;
};

const MARKS: Readonly<Record<InlineMark, Mark>> = {
  strong: { node: "StrongEmphasis", marker: "**" },
  emphasis: { node: "Emphasis", marker: "*" },
  strikethrough: { node: "Strikethrough", marker: "~~" },
  code: { node: "InlineCode", marker: "`" },
};

const BLOCKED = new Set([
  "FencedCode",
  "CodeBlock",
  "HTMLBlock",
  "CommentBlock",
]);

const LITERAL = new Set(["InlineCode", "URL"]);

const CONTAINER =
  /^(?:Paragraph|ATXHeading[1-6]|SetextHeading[12]|TableCell)$/v;

type Point = {
  /** 本文の中の位置。 */
  readonly position: number;
  /** 境界で入るノードの側。 */
  readonly side: -1 | 1;
};

const chainAt = (tree: Tree, { position, side }: Point): SyntaxNode[] => {
  const nodes: SyntaxNode[] = [];

  for (
    let node: SyntaxNode | null = tree.resolveInner(position, side);
    node !== null;
    node = node.parent
  ) {
    nodes.push(node);
  }

  return nodes;
};

const trimmedRange = (state: EditorState): Span => {
  const { from, to } = state.selection.main;
  const text = state.sliceDoc(from, to);
  const lead = /^\s*/v.exec(text)?.[0].length ?? 0;

  if (lead === text.length) {
    return { from, to: from };
  }

  return { from: from + lead, to: to - (/\s*$/v.exec(text)?.[0].length ?? 0) };
};

const containerOf = (chain: readonly SyntaxNode[]): SyntaxNode | undefined =>
  chain.find(({ name }) => CONTAINER.test(name));

const inSameContainer = (
  starts: readonly SyntaxNode[],
  ends: readonly SyntaxNode[],
): boolean => {
  const start = containerOf(starts);
  const end = containerOf(ends);

  return (
    start !== undefined &&
    end !== undefined &&
    start.from === end.from &&
    start.name === end.name
  );
};

const covers = (node: SyntaxNode, { from, to }: Span): boolean => {
  const open = node.firstChild;
  const close = node.lastChild;

  if (open === null || close === null) {
    return false;
  }

  return from === to
    ? open.to <= from && from <= close.from
    : node.from <= from && to <= node.to;
};

const unwrap = (state: EditorState, node: SyntaxNode): TransactionSpec => {
  const { from, to } = trimmedRange(state);
  const open = node.firstChild;
  const close = node.lastChild;

  const changes: ChangeSpec[] = [
    { from: open?.from ?? node.from, to: open?.to ?? node.from },
    { from: close?.from ?? node.to, to: close?.to ?? node.to },
  ];

  const set = state.changes(changes);

  return {
    changes: set,
    selection: EditorSelection.single(set.mapPos(from, 1), set.mapPos(to, -1)),
    annotations: isolateHistory.of("full"),
    scrollIntoView: true,
    userEvent: "input",
  };
};

const longestRun = (text: string): number =>
  Math.max(0, ...(text.match(/`+/gv) ?? []).map(({ length }) => length));

const wrap = (state: EditorState, { marker, node }: Mark): TransactionSpec => {
  const { from, to } = trimmedRange(state);
  const text = state.sliceDoc(from, to);
  const isCode = node === MARKS.code.node;

  const mark =
    isCode && text !== "" ? "`".repeat(longestRun(text) + 1) : marker;

  const pad = isCode && /^`|`$/v.test(text) ? " " : "";
  const head = `${mark}${pad}`;
  const tail = `${pad}${mark}`;

  return {
    changes: [
      { from, insert: head },
      { from: to, insert: tail },
    ],
    selection: EditorSelection.single(from + head.length, to + head.length),
    annotations: isolateHistory.of("full"),
    scrollIntoView: true,
    userEvent: "input",
  };
};

/** 選んだ範囲を、行内の書式で囲むか、囲まれていれば記号を外す変更を作る。 */
export const markToggle = (
  state: EditorState,
  mark: InlineMark,
): TransactionSpec | null => {
  const range = trimmedRange(state);
  const tree = wholeSyntaxTree(state);
  const starts = chainAt(tree, { position: range.from, side: 1 });
  const ends = chainAt(tree, { position: range.to, side: -1 });
  const names = [...starts, ...ends].map(({ name }) => name);
  const { node } = MARKS[mark];

  if (names.some((name) => BLOCKED.has(name))) {
    return null;
  }

  const existing = starts.find(
    (candidate) => candidate.name === node && covers(candidate, range),
  );

  if (existing !== undefined) {
    return unwrap(state, existing);
  }

  const isLiteral = mark !== "code" && names.some((name) => LITERAL.has(name));
  const isCrossing = range.from !== range.to && !inSameContainer(starts, ends);

  return isLiteral || isCrossing ? null : wrap(state, MARKS[mark]);
};
