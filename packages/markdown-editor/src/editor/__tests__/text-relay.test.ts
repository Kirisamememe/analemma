import { history, undo } from "@codemirror/commands";
import {
  EditorState,
  type Transaction,
  type TransactionSpec,
} from "@codemirror/state";
import { describe, expect, test } from "bun:test";

import { lastChangedEnd, relayOf } from "../text-relay";

/** 変更を送り合う、2つのエディタの状態。 */
type Pair = {
  /** 取り消しの履歴を持つ側の状態。 */
  readonly owner: EditorState;
  /** もう片方の状態。 */
  readonly follower: EditorState;
};

const pairOf = (doc: string): Pair => ({
  owner: EditorState.create({ doc, extensions: [history()] }),
  follower: EditorState.create({ doc }),
});

const applied = (state: EditorState, spec: TransactionSpec): Transaction =>
  state.update(spec);

const relayedTo = (
  state: EditorState,
  transaction: Transaction,
): EditorState => {
  const spec = relayOf(transaction);

  return spec === undefined ? state : state.update(spec).state;
};

const undone = (state: EditorState): Transaction | undefined => {
  const transactions: Transaction[] = [];

  undo({
    state,
    dispatch: (transaction) => {
      transactions.push(transaction);
    },
  });

  return transactions[0];
};

describe("本文の変更を送る形", () => {
  test("片方で打った文字が、もう片方の同じ位置に入ること", () => {
    const { follower, owner } = pairOf("本文");
    const typed = applied(follower, { changes: { from: 1, insert: "の" } });

    expect(relayedTo(owner, typed).doc.toString()).toBe("本の文");
  });

  test("送られてきた変更は、送り返さないこと", () => {
    const { follower, owner } = pairOf("本文");
    const typed = applied(follower, { changes: { from: 2, insert: "。" } });
    const spec = relayOf(typed);

    expect(spec === undefined ? undefined : relayOf(owner.update(spec))).toBe(
      undefined,
    );
  });

  test("本文を変えない操作は、送らないこと", () => {
    const { follower } = pairOf("本文");

    expect(relayOf(applied(follower, { selection: { anchor: 1 } }))).toBe(
      undefined,
    );
  });

  test("どの操作かの印を、送る先にも付けること", () => {
    const { follower, owner } = pairOf("本文");

    const typed = applied(follower, {
      changes: { from: 2, insert: "あ" },
      userEvent: "input.type",
    });

    const spec = relayOf(typed);

    expect(
      spec === undefined ? false : owner.update(spec).isUserEvent("input.type"),
    ).toBe(true);
  });

  test("もう片方で打った文字を、履歴を持つ側で取り消せて、取り消しが、もう片方にも届くこと", () => {
    const { follower, owner } = pairOf("本文");

    const typed = applied(follower, {
      changes: { from: 2, insert: "を書く" },
      userEvent: "input.type",
    });

    const undoing = undone(relayedTo(owner, typed));

    expect(undoing?.state.doc.toString()).toBe("本文");
    expect(
      undoing === undefined
        ? undefined
        : relayedTo(typed.state, undoing).doc.toString(),
    ).toBe("本文");
  });
});

describe("変わった範囲の終わり", () => {
  test("文字を入れた変更は、入れた文字の終わりを返すこと", () => {
    const { owner } = pairOf("本文");

    expect(
      lastChangedEnd(applied(owner, { changes: { from: 1, insert: "あい" } })),
    ).toBe(3);
  });

  test("文字を消した変更は、消した位置を返すこと", () => {
    const { owner } = pairOf("本文の終わり");

    expect(
      lastChangedEnd(applied(owner, { changes: { from: 2, to: 5 } })),
    ).toBe(2);
  });

  test("離れた2か所を変えた変更は、後ろの範囲の終わりを返すこと", () => {
    const { owner } = pairOf("本文の終わり");

    expect(
      lastChangedEnd(
        applied(owner, {
          changes: [
            { from: 0, insert: "「" },
            { from: 6, insert: "」" },
          ],
        }),
      ),
    ).toBe(8);
  });

  test("本文を変えない操作は、何も返さないこと", () => {
    const { owner } = pairOf("本文");

    expect(lastChangedEnd(applied(owner, { selection: { anchor: 1 } }))).toBe(
      undefined,
    );
  });

  test("もう片方で打った文字の取り消しは、履歴を持つ側の選択ではなく、取り消した位置を返すこと", () => {
    const { follower, owner } = pairOf("一行目\n二行目");

    const typed = applied(follower, {
      changes: { from: 7, insert: "を書く" },
      userEvent: "input.type",
    });

    const undoing = undone(relayedTo(owner, typed));

    expect(undoing?.state.selection.main.head).toBe(0);
    expect(undoing === undefined ? undefined : lastChangedEnd(undoing)).toBe(7);
  });
});
