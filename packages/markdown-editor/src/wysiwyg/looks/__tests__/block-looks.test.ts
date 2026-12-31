import { describe, expect, test } from "bun:test";

import { looksOf } from "../../../testing/look-scenes";

describe("見出しの見た目", () => {
  test("見出しの行に class を付け、`#` と直後の空白を隠すこと", () => {
    expect(looksOf({ doc: "## 見出し\n本文" })).toEqual([
      "line mde-heading mde-heading-2 @0",
      "hide ## ",
    ]);
  });

  test("カーソルが見出しの行にあれば、`#` を隠さないこと", () => {
    expect(looksOf({ doc: "## 見出し\n本文", cursor: 6 })).toEqual([
      "line mde-heading mde-heading-2 @0",
    ]);
  });

  test("見出しの中の記法にも、見た目を付けること", () => {
    expect(looksOf({ doc: "# **強調**の見出し" })).toEqual([
      "line mde-heading mde-heading-1 @0",
      "hide # ",
      "mde-strong **強調**",
      "hide **",
      "hide **",
    ]);
  });

  test("Setext の見出しは、最初の行に class を付け、下線を隠すこと", () => {
    expect(looksOf({ doc: "見出し\n===\n本文" })).toEqual([
      "line mde-heading mde-heading-1 @0",
      "hide ===",
    ]);
  });

  test("複数行の Setext の見出しは、下線の前のすべての行に class を付けること", () => {
    expect(looksOf({ doc: "見出し1行目\n見出し2行目\n===" })).toEqual([
      "line mde-heading mde-heading-1 @0",
      "line mde-heading mde-heading-1 @7",
      "hide ===",
    ]);
  });
});

describe("ブロックの見た目", () => {
  test("引用の行に class を付け、`>` と直後の空白を隠すこと", () => {
    expect(looksOf({ doc: "> 引用\n> 続き" })).toEqual([
      "line mde-quote @0",
      "line mde-quote @5",
      "hide > ",
      "hide > ",
    ]);
  });

  test("カーソルがある行の `>` だけは、隠さないこと", () => {
    expect(looksOf({ doc: "> 引用\n> 続き", cursor: 3 })).toEqual([
      "line mde-quote @0",
      "line mde-quote @5",
      "hide > ",
    ]);
  });

  test.each([
    "> | **題** |\n> | --- |\n> | 本文 |",
    "> ![**題**](\n> a.png)",
    "> ![**題\n> 本文**](a.png)",
  ])(
    "引用の中の表と画像を編集するとき、カーソルの無い行の引用の記号だけを隠すこと(%j)",
    (doc) => {
      const marks = doc.split("\n").map(() => "hide > ");

      const inline = (cursor: number) =>
        looksOf({ doc, cursor }).filter((look) => !look.startsWith("line "));

      expect(inline(0)).toEqual(marks.slice(1));
      expect(inline(doc.indexOf("\n") + 2)).toEqual(marks.slice(1));
    },
  );

  test("引用の中のコードブロックは、2行目からの `>` も隠すこと", () => {
    expect(looksOf({ doc: "> ```ts\n> code\n> ```" })).toEqual([
      "line mde-quote @0",
      "line mde-quote @8",
      "line mde-quote @15",
      "hide > ",
      "line mde-codeblock mde-fence mde-fence-quiet mde-codeblock-first @0",
      "line mde-codeblock @8",
      "line mde-codeblock mde-fence mde-fence-quiet mde-codeblock-last @15",
      "hide ```",
      "hide ```",
      "hide > ",
      "hide > ",
    ]);
  });

  test("引用の中の、字下げした段落と、行をまたぐインラインコードも、2行目の `>` を隠すこと", () => {
    expect(looksOf({ doc: ">     code\n>     more" })).toEqual([
      "line mde-quote @0",
      "line mde-quote @11",
      "hide > ",
      "hide > ",
    ]);
    expect(looksOf({ doc: "> `a\n> b`" })).toEqual([
      "line mde-quote @0",
      "line mde-quote @5",
      "hide > ",
      "mde-code `a\n> b`",
      "hide `",
      "hide `",
      "hide > ",
    ]);
  });

  test("箇条書きの記号を、widget に置き換えること", () => {
    expect(
      looksOf({ doc: "- 一\n* 二" }).filter((look) =>
        look.startsWith("widget "),
      ),
    ).toEqual(["widget bullet - ", "widget bullet * "]);
  });

  test("先頭の箇条書きにカーソルがあるときは、後ろの項目だけ表示用の記号にすること", () => {
    expect(
      looksOf({ doc: "- 一\n\n1. 二", cursor: 1 }).filter((look) =>
        look.startsWith("widget "),
      ),
    ).toEqual(["widget number:1 1. "]);
  });

  test("タスクリストは箇条書きの記号と区切りの空白を隠し、チェックボックスを置くこと", () => {
    expect(
      looksOf({ doc: "- [x] 済\n- [ ] 未" }).filter(
        (look) => !look.startsWith("line "),
      ),
    ).toEqual([
      "hide  ",
      "hide - ",
      "widget task:true [x]",
      "hide  ",
      "hide - ",
      "widget task:false [ ]",
    ]);
  });

  test("フェンスのコードの行に class を付け、フェンスの記号を隠して、言語の文字を残すこと", () => {
    expect(looksOf({ doc: "```ts\ncode\n```" })).toEqual([
      "line mde-codeblock mde-fence mde-fence-quiet mde-codeblock-first @0",
      "line mde-codeblock @6",
      "line mde-codeblock mde-fence mde-fence-quiet mde-codeblock-last @11",
      "hide ```",
      "hide ```",
    ]);
  });

  test("カーソルがコードブロックの中にあれば、フェンスの記号を隠さないこと", () => {
    expect(looksOf({ doc: "```ts\ncode\n```", cursor: 8 })).toEqual([
      "line mde-codeblock mde-fence mde-codeblock-first @0",
      "line mde-codeblock @6",
      "line mde-codeblock mde-fence mde-codeblock-last @11",
    ]);
  });

  test("閉じていないフェンスのコードは、最後の行を、フェンスの行にしないこと", () => {
    expect(looksOf({ doc: "```\ncode" })).toEqual([
      "line mde-codeblock mde-fence mde-fence-quiet mde-codeblock-first @0",
      "line mde-codeblock mde-codeblock-last @4",
      "hide ```",
    ]);
  });

  test("字下げしたフェンスのコードは、カーソルが、開始の行の字下げにあっても、フェンスの記号を隠さないこと", () => {
    expect(looksOf({ doc: "  ```ts\n  x\n  ```", cursor: 0 })).toEqual([
      "line mde-codeblock mde-fence mde-codeblock-first @0",
      "line mde-codeblock @8",
      "line mde-codeblock mde-fence mde-codeblock-last @12",
    ]);
  });

  test("閉じていないフェンスのコードの、最後の空行は、コードの行として描くこと", () => {
    expect(looksOf({ doc: "```\n" })).toEqual([
      "line mde-codeblock mde-fence mde-fence-quiet mde-codeblock-first @0",
      "line mde-codeblock mde-codeblock-last @4",
      "hide ```",
    ]);
  });

  test("コードブロックの中の記法と空行には、見た目を付けないこと", () => {
    expect(looksOf({ doc: "```\n**a**\n\n# b\n```" })).toEqual([
      "line mde-codeblock mde-fence mde-fence-quiet mde-codeblock-first @0",
      "line mde-codeblock @4",
      "line mde-codeblock @10",
      "line mde-codeblock @11",
      "line mde-codeblock mde-fence mde-fence-quiet mde-codeblock-last @15",
      "hide ```",
      "hide ```",
    ]);
  });

  test("4つの空白で字下げした段落の強調を描くこと", () => {
    expect(looksOf({ doc: "    **本文**\n    続き" })).toEqual([
      "mde-strong **本文**",
      "hide **",
      "hide **",
    ]);
  });

  test("水平線を widget に置き換え、カーソルがその行にあれば、そのまま出すこと", () => {
    expect(looksOf({ doc: "本文\n\n---" })).toEqual([
      "widget rule ---",
      "line mde-blank @3",
    ]);
    expect(looksOf({ doc: "本文\n\n---", cursor: 5 })).toEqual([
      "line mde-blank @3",
    ]);
  });

  test("空行に class を付け、見出しの直後の空行は、別の class にすること", () => {
    expect(looksOf({ doc: "# 題\n\n本文\n\n後" })).toEqual([
      "line mde-heading mde-heading-1 @0",
      "hide # ",
      "line mde-blank mde-blank-tight @4",
      "line mde-blank @8",
    ]);
  });

  test("字下げした見出しと、引用・箇条書きの中の見出しの直後の空行も、別の class にすること", () => {
    expect(
      ["  # 題\n\n本文", "> # 題\n\n本文", "- # 題\n\n本文"].map((doc) =>
        looksOf({ doc }).filter((look) => look.includes("mde-blank")),
      ),
    ).toEqual([
      ["line mde-blank mde-blank-tight @6"],
      ["line mde-blank mde-blank-tight @6"],
      ["line mde-blank mde-blank-tight @6"],
    ]);
  });

  test("見た目を作る範囲の外の行には、見た目を付けないこと", () => {
    expect(looksOf({ doc: "> 一\n> 二\n> 三", until: 3 })).toEqual([
      "line mde-quote @0",
      "hide > ",
    ]);
  });
});
