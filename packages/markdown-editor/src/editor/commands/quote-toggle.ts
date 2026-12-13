import type {
  ChangeSpec,
  EditorState,
  Line,
  TransactionSpec,
} from "@codemirror/state";
import type { SyntaxNode, Tree } from "@lezer/common";

import { QUOTE_BLOCK } from "@analemma/markdown-parser/syntax";

import { wholeSyntaxTree } from "../markdown-language";
import { selectedLines } from "../selected-lines";
import { commandSpec, mappedSelection, WHOLE_BLOCKS } from "./command-spec";

type Found = {
  /** 行が、引用の中か。 */
  isQuoted: boolean;
  /** 行にある、一番外の引用の記号。 */
  mark: SyntaxNode | undefined;
};

type Row = Readonly<Found> & {
  /** 変える行。 */
  readonly line: Line;
};

const targetLines = (state: EditorState, tree: Tree): Line[] => {
  const lines = selectedLines(state);
  const span = { from: lines[0]?.from ?? 0, to: lines.at(-1)?.to ?? 0 };

  tree.iterate({
    ...span,
    enter: ({ name, from, to }) => {
      if (!WHOLE_BLOCKS.has(name)) {
        return undefined;
      }

      span.from = Math.min(span.from, state.doc.lineAt(from).from);
      span.to = Math.max(span.to, state.doc.lineAt(to).to);

      return false;
    },
  });

  const first = state.doc.lineAt(span.from).number;
  const last = state.doc.lineAt(span.to).number;

  return Array.from({ length: last - first + 1 }, (_, index) =>
    state.doc.line(first + index),
  );
};

const rowOf = (tree: Tree, line: Line): Row => {
  const found: Found = { isQuoted: false, mark: undefined };

  tree.iterate({
    from: line.from,
    to: line.to,
    enter: ({ name, from, node }) => {
      found.isQuoted ||= name === QUOTE_BLOCK;

      if (
        name === "QuoteMark" &&
        found.mark === undefined &&
        from >= line.from
      ) {
        found.mark = node;
      }
    },
  });

  return { line, ...found };
};

const isBlank = ({ text }: Line): boolean => text.trim() === "";

const removal = (state: EditorState, { mark }: Row): ChangeSpec[] => {
  if (mark === undefined) {
    return [];
  }

  const space = state.sliceDoc(mark.to, mark.to + 1) === " " ? 1 : 0;

  return [{ from: mark.from, to: mark.to + space }];
};

const addition = ({ line }: Row): ChangeSpec => ({
  from: line.from,
  insert: line.text === "" ? ">" : "> ",
});

/** 選んだ行を、引用にするか、すべてが引用の中なら1段外す変更を作る。 */
export const quoteToggle = (state: EditorState): TransactionSpec => {
  const tree = wholeSyntaxTree(state);
  const rows = targetLines(state, tree).map((line) => rowOf(tree, line));
  const texts = rows.filter(({ line }) => !isBlank(line));
  const isQuoted = texts.length > 0 && texts.every((row) => row.isQuoted);

  const set = state.changes(
    rows.flatMap((row) => (isQuoted ? removal(state, row) : addition(row))),
  );

  return commandSpec({ changes: set, selection: mappedSelection(state, set) });
};
