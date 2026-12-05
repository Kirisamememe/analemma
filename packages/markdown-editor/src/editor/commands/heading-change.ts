import type {
  ChangeSpec,
  EditorState,
  TransactionSpec,
} from "@codemirror/state";
import type { SyntaxNode } from "@lezer/common";

import type { Span } from "../../wysiwyg/looks/planning";
import { wholeSyntaxTree } from "../markdown-language";
import { contentStart, selectedLines } from "../selected-lines";
import { commandSpec, mappedSelection, WHOLE_BLOCKS } from "./command-spec";

/** 見出しの深さ。 */
export type HeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;

const ATX = /^ATXHeading(?<level>[1-6])$/v;
const SETEXT = /^SetextHeading[12]$/v;

const linesOf = (state: EditorState): Span => {
  const lines = selectedLines(state);

  return { from: lines[0]?.from ?? 0, to: lines.at(-1)?.to ?? 0 };
};

type Context = {
  /** 変える前の状態。 */
  readonly state: EditorState;
  /** 変えたい見出しの深さ。 */
  readonly level: HeadingLevel | null;
  /** 見出しの先頭に付ける記号。 */
  readonly prefix: string;
  /** 変える行の範囲。 */
  readonly range: Span;
};

const atxChanges = (
  { state, level, prefix }: Context,
  node: SyntaxNode,
): ChangeSpec[] => {
  const [open, close] = node.getChildren("HeaderMark");
  const current = Number(ATX.exec(node.name)?.groups?.["level"]);

  if (open === undefined || current === level) {
    return [];
  }

  const gap =
    /^[\t ]*/v.exec(state.sliceDoc(open.to, node.to))?.[0].length ?? 0;

  const changes: ChangeSpec[] = [
    { from: open.from, to: open.to + gap, insert: prefix },
  ];

  if (level === null && close !== undefined) {
    const before = state.sliceDoc(open.to + gap, close.from);
    const blank = before.length - before.trimEnd().length;

    changes.push({ from: close.from - blank, to: close.to });
  }

  return changes;
};

const setextChanges = (
  { state, prefix }: Context,
  node: SyntaxNode,
): ChangeSpec[] => {
  const underline = node.getChild("HeaderMark");

  if (underline === null) {
    return [];
  }

  const line = state.doc.lineAt(underline.from);
  const removal = { from: line.from - 1, to: line.to };

  return prefix === ""
    ? [removal]
    : [{ from: node.from, insert: prefix }, removal];
};

const paragraphChanges = (
  { state, prefix, range }: Context,
  node: SyntaxNode,
): ChangeSpec[] => {
  const { doc } = state;
  const first = doc.lineAt(node.from).number;
  const start = doc.lineAt(Math.max(node.from, range.from)).number;
  const end = doc.lineAt(Math.min(node.to, range.to)).number;

  return Array.from({ length: end - start + 1 }, (_, index) => {
    const line = doc.line(start + index);

    return {
      from: line.number === first ? node.from : contentStart(line),
      insert: prefix,
    };
  });
};

/** 選んだ行の段落と見出しを、指定した深さの見出しか、段落に変える変更を作る。 */
export const headingChange = (
  state: EditorState,
  level: HeadingLevel | null,
): TransactionSpec | null => {
  const range = linesOf(state);
  const prefix = level === null ? "" : `${"#".repeat(level)} `;
  const context: Context = { state, level, prefix, range };
  const changes: ChangeSpec[] = [];

  wholeSyntaxTree(state).iterate({
    ...range,
    enter: ({ name, node }) => {
      if (WHOLE_BLOCKS.has(name)) {
        return false;
      }

      if (ATX.test(name)) {
        changes.push(...atxChanges(context, node));
      } else if (SETEXT.test(name)) {
        changes.push(...setextChanges(context, node));
      } else if (name === "Paragraph" && level !== null) {
        changes.push(...paragraphChanges(context, node));
      }

      return undefined;
    },
  });

  if (changes.length === 0) {
    return null;
  }

  const set = state.changes(changes);

  return commandSpec({ changes: set, selection: mappedSelection(state, set) });
};
