import { isolateHistory } from "@codemirror/commands";
import {
  type ChangeSpec,
  EditorSelection,
  type EditorState,
  type Line,
  type TransactionSpec,
} from "@codemirror/state";

const QUOTED = /^[\t ]{0,3}>/v;
const QUOTE_MARK = /^[\t ]{0,3}> ?/v;

const selectedLines = ({ doc, selection }: EditorState): Line[] => {
  const { from, to } = selection.main;
  const end = to > from && doc.lineAt(to).from === to ? to - 1 : to;
  const first = doc.lineAt(from).number;
  const last = doc.lineAt(end).number;

  return Array.from({ length: last - first + 1 }, (_, index) =>
    doc.line(first + index),
  );
};

const isBlank = ({ text }: Line): boolean => text.trim() === "";

const removal = (line: Line): ChangeSpec[] => {
  const mark = QUOTE_MARK.exec(line.text)?.[0];

  return mark === undefined
    ? []
    : [{ from: line.from, to: line.from + mark.length }];
};

const addition = (line: Line): ChangeSpec[] => [
  { from: line.from, insert: isBlank(line) ? ">" : "> " },
];

/** 選んだ行を、引用にするか、すべてが引用なら1段外す変更を作る。 */
export const quoteToggle = (state: EditorState): TransactionSpec => {
  const lines = selectedLines(state);
  const texts = lines.filter((line) => !isBlank(line));

  const isQuoted =
    texts.length > 0 && texts.every(({ text }) => QUOTED.test(text));

  const set = state.changes(
    lines.flatMap((line) => (isQuoted ? removal(line) : addition(line))),
  );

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
