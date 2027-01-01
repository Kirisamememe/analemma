import type {
  EditorState,
  Extension,
  StateCommand,
  TransactionSpec,
} from "@codemirror/state";
import { keymap } from "@codemirror/view";
import type { SyntaxNode } from "@lezer/common";

import { listNumbering } from "../wysiwyg/looks/list-number";
import { LITERAL_BLOCKS, wholeSyntaxTree } from "./markdown-language";

/** カーソルの手前にある、行の一番内側の、箇条書きか引用の記号。 */
type Marked = {
  /** 記号のノード。 */
  readonly mark: SyntaxNode;
  /** 行に、中身を Markdown として読まないブロックがあるか。 */
  readonly literal: boolean;
};

/** 本文の1か所の書き換え。 */
type Edit = {
  /** 書き換える範囲の始まり。 */
  readonly from: number;
  /** 書き換える範囲の終わり。 */
  readonly to: number;
  /** 範囲に入れる文字。 */
  readonly insert: string;
};

/** 後ろの項目が箇条書きのまま残るかを確かめるための、書き換え。 */
type Trial = {
  /** 書き換える項目の記号のノード。 */
  readonly mark: SyntaxNode;
  /** 試しに読ませる書き換え。 */
  readonly trial: Edit;
};

const MAX_GAP = 4;
const CONTAINERS = /[^\t >]/gv;
const QUOTES = /^(?:[\t ]*> ?)*/v;
const BLANKS = /^[\t ]*/v;
const BLANK = /^[\t ]$/v;
const NO_TEXT = /^[\t >]*$/v;
const BODY = /^(?<gap>[\t ]*)(?<task>\[[ Xx]\](?:[\t ]+|$))?/v;
const LIST_MARK = "ListMark";
const MARKS = new Set([LIST_MARK, "QuoteMark"]);

// ----------------------------------------------------------------------------
// 記号の読み取り
// ----------------------------------------------------------------------------

const markedAt = (state: EditorState, position: number): Marked | undefined => {
  const line = state.doc.lineAt(position);
  const marks: SyntaxNode[] = [];
  const literals: string[] = [];

  wholeSyntaxTree(state).iterate({
    from: line.from,
    to: line.to,
    enter: ({ name, node }) => {
      if (LITERAL_BLOCKS.has(name)) {
        literals.push(name);
      }

      if (MARKS.has(name) && node.from >= line.from && node.to <= position) {
        marks.push(node);
      }
    },
  });

  const mark = marks.at(-1);

  return mark && { mark, literal: literals.length > 0 };
};

const blanksAt = (state: EditorState, position: number): number =>
  BLANKS.exec(state.sliceDoc(position, state.doc.lineAt(position).to))?.[0]
    .length ?? 0;

const prefixOf = (state: EditorState, mark: SyntaxNode): string =>
  state
    .sliceDoc(state.doc.lineAt(mark.from).from, mark.from)
    .replaceAll(CONTAINERS, " ");

const quotesOf = (state: EditorState, mark: SyntaxNode): string =>
  QUOTES.exec(prefixOf(state, mark))?.[0] ?? "";

const hasText = (state: EditorState, number: number): boolean =>
  number >= 1 &&
  number <= state.doc.lines &&
  !NO_TEXT.test(state.doc.line(number).text);

const bodyOf = (state: EditorState, mark: SyntaxNode) => {
  const rest = state.sliceDoc(mark.to, state.doc.lineAt(mark.from).to);
  const body = BODY.exec(rest);
  const gap = body?.groups?.["gap"] ?? "";

  return {
    gap: gap === "" || gap.length > MAX_GAP ? " " : gap,
    start: mark.to + (body?.[0].length ?? 0),
    task: body?.groups?.["task"] === undefined ? "" : "[ ] ",
    text: rest.slice(body?.[0].length ?? 0),
  };
};

const contentStart = (state: EditorState, mark: SyntaxNode): number =>
  mark.name === LIST_MARK
    ? bodyOf(state, mark).start
    : mark.to + Number(BLANK.test(state.sliceDoc(mark.to, mark.to + 1)));

const nextMarkOf = (item: SyntaxNode | null): SyntaxNode | null => {
  const next = item?.nextSibling ?? null;

  return next === null || next.name === "ListItem"
    ? (next?.getChild(LIST_MARK) ?? null)
    : nextMarkOf(next);
};

const blankBeforeNext = (
  state: EditorState,
  { mark, trial }: Trial,
): Edit[] => {
  const next = mark.name === LIST_MARK ? nextMarkOf(mark.parent) : null;

  if (next === null) {
    return [];
  }

  const { changes, state: tried } = state.update({ changes: trial });
  const at = changes.mapPos(next.from, 1);
  const kept = wholeSyntaxTree(tried).resolveInner(at, 1).name === LIST_MARK;
  const { from } = state.doc.lineAt(next.from);
  const insert = `${quotesOf(state, next).trimEnd()}${state.lineBreak}`;

  return kept ? [] : [{ from, to: from, insert }];
};

const replaced = (
  { from, insert, to }: Edit,
  after: readonly Edit[] = [],
): TransactionSpec => ({
  changes: [{ from, to, insert }, ...after],
  selection: { anchor: from + insert.length },
  scrollIntoView: true,
  userEvent: "input",
});

// ----------------------------------------------------------------------------
// 箇条書きの Enter
// ----------------------------------------------------------------------------

const nextItem = (state: EditorState, mark: SyntaxNode): string => {
  const { gap, task } = bodyOf(state, mark);
  const item = mark.parent;
  const list = item?.parent;

  const label =
    item && list?.name === "OrderedList"
      ? `${String(listNumbering(list, state)(item) + 1)}${state.sliceDoc(mark.to - 1, mark.to)}`
      : state.sliceDoc(mark.from, mark.to);

  return `${prefixOf(state, mark)}${label}${gap}${task}`;
};

const parentMark = (
  state: EditorState,
  mark: SyntaxNode,
): SyntaxNode | undefined => {
  const item = mark.parent?.parent?.parent;
  const parent = item?.name === "ListItem" ? item.getChild(LIST_MARK) : null;

  return parent && parent.from < state.doc.lineAt(mark.from).from
    ? parent
    : undefined;
};

const endedList = (state: EditorState, mark: SyntaxNode): TransactionSpec => {
  const { from, number, to } = state.doc.lineAt(mark.from);
  const quotes = quotesOf(state, mark);
  const blank = quotes.trimEnd();

  const before = hasText(state, number - 1) ? `${blank}${state.lineBreak}` : "";

  return replaced(
    { from, to, insert: `${before}${quotes}` },
    hasText(state, number + 1)
      ? [{ from: to, to, insert: `${state.lineBreak}${blank}` }]
      : [],
  );
};

const enteredItem = (
  state: EditorState,
  mark: SyntaxNode,
): TransactionSpec | undefined => {
  const { empty, from, to } = state.selection.main;
  const line = state.doc.lineAt(from);
  const { start, text } = bodyOf(state, mark);

  if (empty && text === "" && (mark.parent?.to ?? 0) <= line.to) {
    const parent = parentMark(state, mark);

    if (parent === undefined) {
      return endedList(state, mark);
    }

    const insert = nextItem(state, parent);
    const trial = { from: line.from, to: line.to, insert: `${insert}a` };

    return replaced(
      { ...trial, insert },
      blankBeforeNext(state, { mark, trial }),
    );
  }

  return from < start
    ? undefined
    : replaced({
        from,
        to: to + blanksAt(state, to),
        insert: `${state.lineBreak}${nextItem(state, mark)}`,
      });
};

// ----------------------------------------------------------------------------
// 引用の Enter
// ----------------------------------------------------------------------------

const endedQuote = (
  state: EditorState,
  mark: SyntaxNode,
): TransactionSpec | undefined => {
  const line = state.doc.lineAt(mark.from);
  const before = line.number > 1 ? state.doc.line(line.number - 1) : undefined;

  return before?.text.trimEnd() === line.text.trimEnd()
    ? {
        changes: [
          { from: before.from + mark.from - line.from, to: before.to },
          { from: mark.from, to: line.to },
        ],
        scrollIntoView: true,
        userEvent: "input",
      }
    : undefined;
};

const enteredQuote = (
  state: EditorState,
  { literal, mark }: Marked,
): TransactionSpec => {
  const { empty, from, to } = state.selection.main;
  const rest = state.sliceDoc(mark.to, state.doc.lineAt(from).to);

  const ended =
    empty && !literal && rest.trim() === ""
      ? endedQuote(state, mark)
      : undefined;

  const gap = BLANKS.exec(state.sliceDoc(mark.to, from))?.[0] ?? "";
  const blanks = literal ? 0 : blanksAt(state, to);
  const next = `${prefixOf(state, mark)}${state.sliceDoc(mark.from, mark.to)}${gap}`;

  return (
    ended ??
    replaced({ from, to: to + blanks, insert: `${state.lineBreak}${next}` })
  );
};

// ----------------------------------------------------------------------------
// コマンドとキー
// ----------------------------------------------------------------------------

/** Enter で、箇条書きの次の項目を始めるか、引用を続け、中身が無ければ終えるコマンド。 */
export const continueMark: StateCommand = ({ dispatch, state }) => {
  const marked = markedAt(state, state.selection.main.from);

  if (marked === undefined || state.readOnly) {
    return false;
  }

  if (marked.mark.name !== LIST_MARK) {
    dispatch(state.update(enteredQuote(state, marked)));

    return true;
  }

  const entered = marked.literal ? undefined : enteredItem(state, marked.mark);

  if (entered) {
    dispatch(state.update(entered));
  }

  return entered !== undefined;
};

/** Backspace で、カーソルが中身の始まりにあるときに、箇条書きか引用の記号をまとめて消すコマンド。 */
export const deleteMark: StateCommand = ({ dispatch, state }) => {
  const { empty, from } = state.selection.main;
  const marked = markedAt(state, from);

  if (
    !empty ||
    marked === undefined ||
    marked.literal ||
    state.readOnly ||
    from === marked.mark.to ||
    from !== contentStart(state, marked.mark)
  ) {
    return false;
  }

  const { mark } = marked;
  const deletion = { from: mark.from, to: from };
  const bare = mark.name === LIST_MARK && bodyOf(state, mark).text === "";
  const trial = { ...deletion, insert: bare ? "a" : "" };

  dispatch(
    state.update({
      changes: [deletion, ...blankBeforeNext(state, { mark, trial })],
      scrollIntoView: true,
      userEvent: "delete.backward",
    }),
  );

  return true;
};

/** 箇条書きと引用の Enter と Backspace を割り当てる拡張。 */
export const markKeys: Extension = keymap.of([
  { key: "Enter", run: continueMark },
  { key: "Backspace", run: deleteMark },
]);
