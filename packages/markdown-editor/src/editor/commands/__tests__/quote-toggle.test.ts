import { undo } from "@codemirror/commands";
import { describe, expect, test } from "bun:test";

import { sceneOf, sceneState } from "../../../testing/editor-scene";
import { quoteToggle } from "../quote-toggle";

const toggled = (scene: string): string => {
  const state = sceneState(scene);

  return sceneOf(state.update(quoteToggle(state)).state);
};

describe("引用の切り替え", () => {
  test.each([
    { name: "カーソルの行を引用にする", scene: "a‸b", expected: "> a‸b" },
    {
      name: "選んだ行を引用にし、空行には記号だけを入れる",
      scene: "«a\n\nb»",
      expected: "> «a\n>\n> b»",
    },
    {
      name: "引用でない行が混ざっていたら、すべてに足す",
      scene: "«> a\n\nb»",
      expected: "> «> a\n>\n> b»",
    },
    {
      name: "箇条書きの行も、そのまま引用にする",
      scene: "- a‸",
      expected: "> - a‸",
    },
    { name: "すべてが引用なら、外す", scene: "> a‸b", expected: "a‸b" },
    { name: "外すのは、1段だけ", scene: "> > a‸", expected: "> a‸" },
    {
      name: "空行を挟んでも、すべてが引用なら外す",
      scene: "«> a\n\n> b»",
      expected: "«a\n\nb»",
    },
    { name: "記号の後ろに空白が無くても外す", scene: ">a‸", expected: "a‸" },
    {
      name: "記号の無い続きの行も、引用の中と見なして外す",
      scene: "«> a\nb»",
      expected: "«a\nb»",
    },
    {
      name: "箇条書きの中の引用を外す",
      scene: "- > a‸",
      expected: "- a‸",
    },
  ])("$name", ({ scene, expected }) => {
    expect(toggled(scene)).toBe(expected);
  });

  describe("コードブロック・表・HTML", () => {
    test.each([
      {
        name: "コードブロックの1行で、コードブロックの全体を引用にする",
        scene: "```\na‸\n\nb\n```",
        expected: "> ```\n> a‸\n>\n> b\n> ```",
      },
      {
        name: "コードの中の > は、引用の記号と見なさない",
        scene: "```\n> a‸\n```",
        expected: "> ```\n> > a‸\n> ```",
      },
      {
        name: "引用の中のコードブロックの1行で、コードブロックの全体から外す",
        scene: "> x\n> ```\n> a‸\n> ```",
        expected: "> x\n```\na‸\n```",
      },
      {
        name: "表の1行で、表の全体を引用にする",
        scene: "| a | b |\n| - | - |\n| c‸ | d |",
        expected: "> | a | b |\n> | - | - |\n> | c‸ | d |",
      },
      {
        name: "HTML の1行で、HTML の全体を引用にする",
        scene: "<div>\nx‸\n</div>",
        expected: "> <div>\n> x‸\n> </div>",
      },
      {
        name: "<? で始まる HTML の1行で、その HTML の全体を引用にする",
        scene: "<?x\na‸\n?>",
        expected: "> <?x\n> a‸\n> ?>",
      },
    ])("$name", ({ scene, expected }) => {
      expect(toggled(scene)).toBe(expected);
    });
  });

  test("選択が次の行の先頭で終わるとき、その行は変えない", () => {
    expect(toggled("«a\n»b")).toBe("> «a\n»b");
  });

  test("1回の取り消しで、元の本文に戻る", () => {
    const state = sceneState("«a\nb»");
    const next = state.update(quoteToggle(state)).state;
    let undone = next;

    undo({
      state: next,
      dispatch: (transaction) => {
        undone = transaction.state;
      },
    });

    expect(undone.sliceDoc()).toBe("a\nb");
  });
});
