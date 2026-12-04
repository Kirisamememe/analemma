import { syntaxTree, syntaxTreeAvailable } from "@codemirror/language";
import type { EditorState, TransactionSpec } from "@codemirror/state";
import type { SyntaxNode } from "@lezer/common";

import type { Span } from "../wysiwyg/looks/planning";
import { wholeSyntaxTree } from "./markdown-language";

const FIRST_HEADINGS = new Set(["ATXHeading1", "SetextHeading1"]);

type Heading = {
  /** 見出しの文字の範囲。 */
  readonly text: Span;
  /** `#` の直後の位置(ATX の見出しだけ)。 */
  readonly markEnd: number | null;
  /** 閉じの `#` の位置(あるときだけ)。 */
  readonly closeStart: number | null;
};

const findFirst = (topNode: SyntaxNode): SyntaxNode | null => {
  for (let node = topNode.firstChild; node !== null; node = node.nextSibling) {
    if (FIRST_HEADINGS.has(node.name)) {
      return node;
    }
  }

  return null;
};

const trimmed = (state: EditorState, { from, to }: Span): Span => {
  const raw = state.sliceDoc(from, to);
  const start = from + (/^[\t ]*/v.exec(raw)?.[0].length ?? 0);
  const end = to - (/[\t ]*$/v.exec(raw)?.[0].length ?? 0);

  return { from: start, to: Math.max(start, end) };
};

const readHeading = (state: EditorState, node: SyntaxNode): Heading => {
  const [open, close] = node.getChildren("HeaderMark");

  if (node.name.startsWith("Setext")) {
    const underline = open?.from ?? node.to;

    return {
      text: trimmed(state, {
        from: node.from,
        to: Math.max(node.from, underline - 1),
      }),
      markEnd: null,
      closeStart: null,
    };
  }

  const markEnd = open?.to ?? node.from;
  const closeStart = close?.from ?? null;

  return {
    text: trimmed(state, { from: markEnd, to: closeStart ?? node.to }),
    markEnd,
    closeStart,
  };
};

const headingOf = (state: EditorState): Heading | null => {
  const found = findFirst(syntaxTree(state).topNode);

  if (found !== null) {
    return readHeading(state, found);
  }

  if (syntaxTreeAvailable(state, state.doc.length)) {
    return null;
  }

  const whole = findFirst(wholeSyntaxTree(state).topNode);

  return whole === null ? null : readHeading(state, whole);
};

const oneLine = (title: string): string =>
  title.replaceAll(/[\r\n]+/gv, " ").trim();

/** 本文の最上位にある最初の H1 の文字を、Markdown の書き方のまま返す。 */
export const firstHeadingText = (state: EditorState): string | null => {
  const heading = headingOf(state);

  return heading === null
    ? null
    : state.sliceDoc(heading.text.from, heading.text.to);
};

const insertion = (state: EditorState, title: string): TransactionSpec => {
  const isBlank = state.sliceDoc().trim() === "";

  return {
    changes: isBlank
      ? { from: 0, to: state.doc.length, insert: `# ${title}\n` }
      : { from: 0, insert: `# ${title}\n\n` },
    userEvent: "input",
  };
};

/** 本文の最初の H1 を、タイトルに書き換える変更を作る(H1 が無ければ先頭に足す)。 */
export const firstHeadingChange = (
  state: EditorState,
  title: string,
): TransactionSpec => {
  const line = oneLine(title);
  const heading = headingOf(state);

  if (heading === null) {
    return insertion(state, line);
  }

  const { text, markEnd, closeStart } = heading;
  const isEmpty = text.from === text.to;
  const prefix = isEmpty && text.from === markEnd ? " " : "";
  const suffix = isEmpty && text.to === closeStart ? " " : "";

  return {
    changes: { ...text, insert: `${prefix}${line}${suffix}` },
    userEvent: "input",
  };
};

/** タイトルが、最初の H1 の文字と同じかを返す。 */
export const isFirstHeading = (state: EditorState, title: string): boolean =>
  firstHeadingText(state) === oneLine(title);
