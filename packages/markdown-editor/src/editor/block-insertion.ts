import type { EditorState, TransactionSpec } from "@codemirror/state";
import type { SyntaxNode } from "@lezer/common";

import type { Span } from "../wysiwyg/looks/planning";
import { markdownLanguage, wholeSyntaxTree } from "./markdown-language";

const LISTS = new Set(["BulletList", "OrderedList"]);
const SEPARATION = 2;

const childAt = (parent: SyntaxNode, { from, to }: Span): SyntaxNode | null => {
  const child = parent.childAfter(from);

  return child !== null && child.from <= to ? child : null;
};

const unitAt = (state: EditorState, line: Span): SyntaxNode | null => {
  const block = childAt(wholeSyntaxTree(state).topNode, line);

  return block !== null && LISTS.has(block.name) ? childAt(block, line) : block;
};

const takesInNext = (text: string): boolean => {
  const next = `${text}\n\n.`;
  const last = markdownLanguage.parser.parse(next).topNode.lastChild;

  return last === null || last.from < next.length - 1;
};

const placeOf = (state: EditorState): Span => {
  const { doc, selection } = state;
  const at = selection.main.to;
  const line = doc.lineAt(at);
  const unit = unitAt(state, line);

  if (unit === null && line.text.trim() === "") {
    return { from: line.from, to: line.to };
  }

  const { from, to } = unit === null || unit.name === "Paragraph" ? line : unit;
  const isBefore = at <= from || takesInNext(state.sliceDoc(from, to));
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

/** カーソルのある行か、その行を含むブロックの隣に、ブロックを1つ差し込む変更を作る。 */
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
