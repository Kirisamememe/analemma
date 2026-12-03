import { history, redo, undo } from "@codemirror/commands";
import {
  EditorState,
  type StateCommand,
  type Transaction,
  type TransactionSpec,
} from "@codemirror/state";
import { describe, expect, test } from "bun:test";

import { outdentListItem } from "../lists/list-indent";
import { markdownLanguage } from "../markdown-language";
import { relayOf, relayToOwner } from "../text-relay";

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

const typedAt = (state: EditorState, at: number): Transaction =>
  state.update({ selection: { anchor: at } }).state.update({
    changes: { from: at, insert: "あ" },
    selection: { anchor: at + 1 },
    userEvent: "input.type",
  });

const sentToOwner = (
  state: EditorState,
  transaction: Transaction,
): EditorState =>
  relayToOwner(transaction).reduce(
    (current, spec) => current.update(spec).state,
    state,
  );

const receivedInOrder = (
  state: EditorState,
  specs: readonly TransactionSpec[],
): Transaction[] => {
  const transactions: Transaction[] = [];

  for (const spec of specs) {
    transactions.push((transactions.at(-1)?.state ?? state).update(spec));
  }

  return transactions;
};

const ran = (command: StateCommand, state: EditorState): EditorState => {
  const states: EditorState[] = [];

  command({
    state,
    dispatch: (transaction) => {
      states.push(transaction.state);
    },
  });

  return states[0] ?? state;
};

describe("選択を動かさずに送る形", () => {
  test("片方で打った文字が、もう片方の同じ位置に入ること", () => {
    const { follower, owner } = pairOf("本文");

    const spec = relayOf(
      applied(owner, { changes: { from: 1, insert: "の" } }),
    );

    expect(
      spec === undefined ? undefined : follower.update(spec).state.sliceDoc(),
    ).toBe("本の文");
  });

  test("送られてきた変更を受けた側は、送り返さないこと", () => {
    const { follower, owner } = pairOf("本文");
    const spec = relayOf(typedAt(owner, 2));

    expect(
      spec === undefined ? undefined : relayToOwner(follower.update(spec)),
    ).toEqual([]);
  });

  test("本文を変えない操作は、送らないこと", () => {
    const { follower } = pairOf("本文");

    expect(relayOf(applied(follower, { selection: { anchor: 1 } }))).toBe(
      undefined,
    );
  });

  test("どの操作かを表す `userEvent` を、送る先にも渡すこと", () => {
    const { follower, owner } = pairOf("本文");
    const spec = relayOf(typedAt(owner, 2));

    expect(
      spec === undefined
        ? false
        : follower.update(spec).isUserEvent("input.type"),
    ).toBe(true);
  });

  test("選択は、送らないこと", () => {
    const { owner } = pairOf("本文");

    expect(relayOf(typedAt(owner, 2))?.selection).toBe(undefined);
  });

  test("履歴を持つ側へ送っても、その側の選択のままで、取り消しても戻らないこと", () => {
    const { follower, owner } = pairOf("- [ ] a\n本文");
    const placed = owner.update({ selection: { anchor: 9 } }).state;

    const spec = relayOf(
      applied(follower, { changes: { from: 3, to: 4, insert: "x" } }),
    );

    const checked = spec === undefined ? placed : placed.update(spec).state;
    const undone = ran(undo, checked);

    expect(checked.sliceDoc()).toBe("- [x] a\n本文");
    expect(checked.selection.main.head).toBe(9);
    expect(undone.sliceDoc()).toBe("- [ ] a\n本文");
    expect(undone.selection.main.head).toBe(9);
  });
});

describe("取り消しの履歴を持つ側へ送る形", () => {
  test("もう片方で打った文字が、同じ位置に入り、選択が、打った後の位置になること", () => {
    const { follower, owner } = pairOf("一行目\n二行目");
    const sent = sentToOwner(owner, typedAt(follower, 7));

    expect(sent.sliceDoc()).toBe("一行目\n二行目あ");
    expect(sent.selection.main.head).toBe(8);
  });

  test("送られてきた変更を順に受けた側は、どれも送り返さないこと", () => {
    const { follower, owner } = pairOf("本文");

    const transactions = receivedInOrder(
      owner,
      relayToOwner(typedAt(follower, 2)),
    );

    expect(transactions.map((transaction) => relayOf(transaction))).toEqual([
      undefined,
      undefined,
    ]);
  });

  test("本文を変えない操作は、送らないこと", () => {
    const { follower } = pairOf("本文");

    expect(
      relayToOwner(applied(follower, { selection: { anchor: 1 } })),
    ).toEqual([]);
  });

  test("もう片方で打った文字を取り消すと、本文が戻り、選択が、打つ前のカーソルの位置に戻ること", () => {
    const { follower, owner } = pairOf("一行目\n二行目");
    const undone = ran(undo, sentToOwner(owner, typedAt(follower, 7)));

    expect(undone.sliceDoc()).toBe("一行目\n二行目");
    expect(undone.selection.main.head).toBe(7);
  });

  test("取り消した後でやり直すと、選択が、打った後のカーソルの位置に戻ること", () => {
    const { follower, owner } = pairOf("一行目\n二行目");

    const redone = ran(
      redo,
      ran(undo, sentToOwner(owner, typedAt(follower, 7))),
    );

    expect(redone.sliceDoc()).toBe("一行目\n二行目あ");
    expect(redone.selection.main.head).toBe(8);
  });

  test("もう片方で続けて打った文字を、1回の取り消しで、まとめて戻すこと", () => {
    const { follower, owner } = pairOf("本文");
    const first = typedAt(follower, 2);
    const second = typedAt(first.state, 3);
    const third = typedAt(second.state, 4);

    const sent = [first, second, third].reduce(
      (state, transaction) => sentToOwner(state, transaction),
      owner,
    );

    expect(sent.sliceDoc()).toBe("本文あああ");
    expect(ran(undo, sent).sliceDoc()).toBe("本文");
  });

  test("貼った箇条書きをすぐに浅くして取り消すと、貼ったままの字下げに戻ること", () => {
    const doc = "- a\n  - b\n\t- c";
    const { owner } = pairOf("");

    const pasted = EditorState.create({
      extensions: [markdownLanguage.extension],
    }).update({
      changes: { from: 0, insert: doc },
      selection: { anchor: doc.length },
      userEvent: "input.paste",
    });

    let recorded = sentToOwner(owner, pasted);
    outdentListItem({
      state: pasted.state,
      dispatch: (change) => {
        recorded = sentToOwner(recorded, change);
      },
    });
    expect(recorded.sliceDoc()).toBe("- a\n  - b\n  - c");
    expect(ran(undo, recorded).sliceDoc()).toBe(doc);
  });

  test("取り消しの結果を、履歴を持たない側へ送れること", () => {
    const { follower, owner } = pairOf("本文");
    const typed = typedAt(follower, 2);
    const transactions: Transaction[] = [];

    undo({
      state: sentToOwner(owner, typed),
      dispatch: (transaction) => {
        transactions.push(transaction);
      },
    });

    const spec = transactions.map((transaction) => relayOf(transaction))[0];

    expect(
      spec === undefined
        ? undefined
        : typed.state.update(spec).state.sliceDoc(),
    ).toBe("本文");
  });
});
