import type { EditorState, TransactionSpec } from "@codemirror/state";
import type { SyntaxNode } from "@lezer/common";

import type { Span } from "../wysiwyg/looks/planning";
import { wholeSyntaxTree } from "./markdown-language";

const UNBROKEN = new Set([
  "CommentBlock",
  "FencedCode",
  "HTMLBlock",
  "LeafDirective",
  "ProcessingInstructionBlock",
  "SetextHeading1",
  "SetextHeading2",
  "Table",
]);

const SEPARATION = 2;

const unbrokenAround = (node: SyntaxNode | null): SyntaxNode | null =>
  node === null || UNBROKEN.has(node.name) ? node : unbrokenAround(node.parent);

const isOpenFence = (node: SyntaxNode): boolean =>
  node.name === "FencedCode" && node.getChildren("CodeMark").length < 2;

const placeOf = (state: EditorState): Span => {
  const { doc, selection } = state;
  const at = selection.main.to;
  const line = doc.lineAt(at);
  const tree = wholeSyntaxTree(state);

  const node =
    unbrokenAround(tree.resolveInner(at, -1)) ??
    unbrokenAround(tree.resolveInner(line.to, -1));

  if (node === null && line.text.trim() === "") {
    return { from: line.from, to: line.to };
  }

  const { from, to } = node ?? line;
  const isBefore = at <= from || (node !== null && isOpenFence(node));
  const edge = isBefore ? doc.lineAt(from).from : doc.lineAt(to).to;

  return { from: edge, to: edge };
};

const breaksAtEnd = (text: string): number =>
  text.trim() === ""
    ? SEPARATION
    : Math.min(
        SEPARATION,
        text.slice(text.trimEnd().length).split("\n").length - 1,
      );

/** カーソルのある行の隣に、ブロックを1つ差し込む変更を作る。 */
export const blockInsertion = (
  state: EditorState,
  block: string,
): TransactionSpec => {
  const { from, to } = placeOf(state);
  const before = SEPARATION - breaksAtEnd(state.sliceDoc(0, from));
  const gap = /^(?:[ \t]*\n){0,2}/v.exec(state.sliceDoc(to))?.[0] ?? "";
  const after = SEPARATION - (gap.split("\n").length - 1);
  const insert = `${"\n".repeat(before)}${block}${"\n".repeat(after)}`;

  return {
    changes: { from, to, insert },
    selection: { anchor: from + insert.length + gap.length },
    scrollIntoView: true,
    userEvent: "input",
  };
};
