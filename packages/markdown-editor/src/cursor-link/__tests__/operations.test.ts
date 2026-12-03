import { history, undo } from "@codemirror/commands";
import {
  EditorState,
  type Transaction,
  type TransactionSpec,
} from "@codemirror/state";
import { describe, expect, test } from "bun:test";

import { relayOf } from "../../editor/text-relay";
import { isOperation } from "../operations";

const stateAt = (anchor: number): EditorState =>
  EditorState.create({
    doc: "- [ ] a\n本文",
    extensions: [history()],
    selection: { anchor },
  });

const CHECK: TransactionSpec = {
  changes: { from: 3, to: 4, insert: "x" },
  userEvent: "input",
};

const checkedFromOther = (state: EditorState): Transaction => {
  const spec = relayOf(state.update(CHECK));

  return state.update(spec ?? {});
};

const undone = (state: EditorState): Transaction[] => {
  const transactions: Transaction[] = [];

  undo({
    state,
    dispatch: (transaction) => {
      transactions.push(transaction);
    },
  });

  return transactions;
};

describe("管理者の操作", () => {
  test("文字を打つことと、カーソルを動かすことを、操作と数えること", () => {
    const state = stateAt(9);

    expect(isOperation(state.update(CHECK))).toBe(true);
    expect(isOperation(state.update({ selection: { anchor: 8 } }))).toBe(true);
  });

  test("本文も選択も変えない更新と、もう片方から送られてきた変更は、数えないこと", () => {
    const state = stateAt(9);

    expect(isOperation(state.update({}))).toBe(false);
    expect(isOperation(checkedFromOther(state))).toBe(false);
  });

  test("離れた所の変更の取り消しで、カーソルが動かなければ、数えないこと", () => {
    const checked = checkedFromOther(stateAt(9)).state;

    expect(undone(checked).map((change) => isOperation(change))).toEqual([
      false,
    ]);
  });

  test("取り消しで、カーソルが動けば、数えること", () => {
    const typed = stateAt(9).update({
      changes: { from: 9, insert: "の" },
      selection: { anchor: 10 },
      userEvent: "input.type",
    }).state;

    const moved = typed.update({ selection: { anchor: 0 } }).state;

    expect(undone(moved).map((change) => isOperation(change))).toEqual([true]);
  });

  test("改行の削除の取り消しのように、カーソルのある行が変われば、数えること", () => {
    const joined = stateAt(7).update({
      changes: { from: 7, to: 8 },
      userEvent: "delete.forward",
    }).state;

    expect(undone(joined).map((change) => isOperation(change))).toEqual([true]);
  });
});
