import { syntaxTree, syntaxTreeAvailable } from "@codemirror/language";
import type {
  ChangeSpec,
  EditorState,
  TransactionSpec,
} from "@codemirror/state";
import type { SyntaxNode } from "@lezer/common";

import type { Span } from "../../wysiwyg/looks/planning";
import { wholeSyntaxTree } from "../markdown-language";
import { escapedHeading, plainHeading } from "./heading-text";

const FIRST_HEADINGS = new Set(["ATXHeading1", "SetextHeading1"]);

const findFirst = (topNode: SyntaxNode): SyntaxNode | null => {
  for (let node = topNode.firstChild; node !== null; node = node.nextSibling) {
    if (FIRST_HEADINGS.has(node.name)) {
      return node;
    }
  }

  return null;
};

const headingOf = (state: EditorState): SyntaxNode | null => {
  const found = findFirst(syntaxTree(state).topNode);

  if (found !== null || syntaxTreeAvailable(state, state.doc.length)) {
    return found;
  }

  return findFirst(wholeSyntaxTree(state).topNode);
};

const plainOf = (state: EditorState, node: SyntaxNode | null): string =>
  node === null ? "" : plainHeading(state.sliceDoc(node.from, node.to));

const oneLine = (title: string): string =>
  title.replaceAll(/[\r\n]+/gv, " ").trim();

const trimmed = (state: EditorState, { from, to }: Span): Span => {
  const raw = state.sliceDoc(from, to);
  const start = from + (/^[\t ]*/v.exec(raw)?.[0].length ?? 0);
  const end = to - (/[\t ]*$/v.exec(raw)?.[0].length ?? 0);

  return { from: start, to: Math.max(start, end) };
};

type Writing = {
  /** 書き換える見出し。 */
  readonly node: SyntaxNode;
  /** 見出しに書く文字。 */
  readonly text: string;
};

const atxChange = (state: EditorState, { node, text }: Writing): ChangeSpec => {
  const [open, close] = node.getChildren("HeaderMark");
  const markEnd = open?.to ?? node.from;
  const closeStart = close?.from ?? null;
  const span = trimmed(state, { from: markEnd, to: closeStart ?? node.to });
  const isEmpty = span.from === span.to;
  const prefix = isEmpty && span.from === markEnd ? " " : "";
  const suffix = isEmpty && span.to === closeStart ? " " : "";

  return { ...span, insert: `${prefix}${text}${suffix}` };
};

const insertion = (state: EditorState, text: string): ChangeSpec =>
  state.sliceDoc().trim() === ""
    ? { from: 0, to: state.doc.length, insert: `# ${text}\n` }
    : { from: 0, insert: `# ${text}\n\n` };

/** 本文の最上位にある最初の H1 の文字を、平文で返す。 */
export const firstHeadingText = (state: EditorState): string | null => {
  const node = headingOf(state);

  return node === null ? null : plainOf(state, node);
};

/** 本文の最初の H1 を、平文のタイトルに書き換える変更を作る。 */
export const firstHeadingChange = (
  state: EditorState,
  title: string,
): TransactionSpec | null => {
  const plain = oneLine(title);
  const node = headingOf(state);

  if (plainOf(state, node) === plain) {
    return null;
  }

  const text = escapedHeading(plain);

  if (node === null) {
    return { changes: insertion(state, text), userEvent: "input" };
  }

  return {
    changes:
      node.name === "ATXHeading1"
        ? atxChange(state, { node, text })
        : { from: node.from, to: node.to, insert: `# ${text}` },
    userEvent: "input",
  };
};
