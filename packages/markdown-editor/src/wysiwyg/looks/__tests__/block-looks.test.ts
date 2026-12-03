import { describe, expect, test } from "bun:test";

import { looksOf, plannedFor } from "../../../testing/look-scenes";

const DRAWINGS = [
  {
    name: "picture",
    figure: () => ({ src: "https://example.com/a.jpg", alt: "写真" }),
  },
];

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

  test("下線で書いた見出しは、最初の行に class を付け、下線を隠すこと", () => {
    expect(looksOf({ doc: "見出し\n===\n本文" })).toEqual([
      "line mde-heading mde-heading-1 @0",
      "hide ===",
    ]);
  });

  test("複数行の、下線で書いた見出しは、下線の前のすべての行に class を付けること", () => {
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

  test("引用の中の、字下げした段落と、行をまたぐ行内のコードも、2行目の `>` を隠すこと", () => {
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

  test("箇条書きの記号を、部品に置き換えること", () => {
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

  test("水平線を部品に置き換え、カーソルがその行にあれば、そのまま出すこと", () => {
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

  test("選択が触れている表の行に、元の記法の class を付けること", () => {
    expect(looksOf({ doc: "| a |\n| - |\n| 1 |\n| 2 |", cursor: 3 })).toEqual([
      "line mde-table-source mde-table-source-first @0",
      "line mde-table-source mde-table-delimiter @6",
      "line mde-table-source @12",
      "line mde-table-source mde-table-source-last @18",
    ]);
  });

  test("中身の行が無い表は、区切りの行を、最後の行にもすること", () => {
    expect(looksOf({ doc: "| a |\n| - |", cursor: 0 })).toEqual([
      "line mde-table-source mde-table-source-first @0",
      "line mde-table-source mde-table-delimiter mde-table-source-last @6",
    ]);
  });

  test("選択が触れている表の中の記法には、見た目を付けないこと", () => {
    expect(
      looksOf({ doc: "| **a** |\n| - |\n| `b` |", cursor: 3 }).filter(
        (look) => !look.startsWith("line "),
      ),
    ).toEqual([]);
  });

  test("引用の中でも選択が触れている表だけに、元の記法の行の高さを当てること", () => {
    expect(looksOf({ doc: "| a |\n| - |\n\n後", cursor: 13 })).toEqual([
      "line mde-blank @12",
    ]);
    expect(
      looksOf({ doc: "> | a |\n> | - |", cursor: 3 })
        .filter((look) => look.includes("mde-table"))
        .map((look) => look.split(" {")[0]),
    ).toEqual([
      "line mde-table-source mde-table-source-first @0",
      "line mde-table-source mde-table-delimiter mde-table-source-last @8",
    ]);
  });

  test("箇条書きの中の二重の引用では、表の編集中もキャプションにも同じ位置に2本の線を引くこと", () => {
    const table = plannedFor({ doc: "- > > | a |\n  > > | - |", cursor: 7 });

    const figure = plannedFor({
      doc: "- > > ::picture[題]{#abc}",
      drawings: DRAWINGS,
    });

    const lines = [...table, ...figure].flatMap((look) =>
      look.kind === "line" &&
      (look.name.startsWith("mde-table") || look.name === "mde-figure-line")
        ? [look.style]
        : [],
    );

    expect(lines).toHaveLength(3);
    expect(new Set(lines).size).toBe(1);
    expect(lines[0]?.match(/linear-gradient/gv)).toHaveLength(2);
  });

  test("表の中身を編集中も、引用の外の記号と内側の番号を区別すること", () => {
    const doc = "- > 1. | a |\n  >    | - |\n  >    | b |";
    const looks = plannedFor({ doc, cursor: doc.indexOf("b") });

    expect(
      looks.flatMap((look) => (look.kind === "widget" ? [look.widget] : [])),
    ).toEqual([
      { type: "bullet", quotes: 0 },
      { type: "number", number: 1, quotes: 1 },
    ]);

    const header = looks.find(
      (look) =>
        look.kind === "line" && look.name.includes("mde-table-source-first"),
    );

    expect(header?.kind === "line" && header.style).toContain(
      "--mde-block-quotes: 1",
    );
  });

  test("引用の中の箇条書きでも画像のキャプションを残し、編集するときは行頭から記法を出すこと", () => {
    const doc = "> - ::picture[**題**]{#abc}";
    const scene = { doc, drawings: DRAWINGS };
    expect(looksOf(scene)).toContain("hide ::picture[");
    expect(looksOf(scene)).toContain("mde-strong **題**");
    expect(
      looksOf({ ...scene, cursor: 0 }).filter((look) =>
        look.startsWith("hide "),
      ),
    ).toEqual(["hide **", "hide **"]);
  });

  test("タスクリストの画像を描くとき、チェックボックスを残すこと", () => {
    const doc = "> - [x] ![図](a.png)";
    expect(looksOf({ doc })).toContain("widget task:true [x]");
    expect(looksOf({ doc })).toContain("hide ![図](a.png)");
    expect(
      looksOf({ doc, cursor: doc.length }).some((look) =>
        look.startsWith("hide "),
      ),
    ).toBe(false);
  });

  test("引用内の表、文中の画像、参照形式の画像の原文に、内側の強調を描かないこと", () => {
    for (const doc of [
      "> | **題** |\n> | --- |",
      "前 ![**図**](a.png)",
      "- ![**図**](a.png)",
      "![**図**][ref]\n\n[ref]: a.png",
      ":::box[**題**]",
    ]) {
      expect(
        looksOf({ doc }).some(
          (look) => look.includes("mde-strong") || look === "hide **",
        ),
      ).toBe(false);
    }
  });

  test.each(["![**図**]", "![**図**][ref]"])(
    "定義がない画像参照 %s の文字を残し、内側の強調を描くこと",
    (doc) => {
      expect(looksOf({ doc })).toEqual([
        "mde-strong **図**",
        "hide **",
        "hide **",
      ]);
    },
  );

  test("定義がない画像参照の中の URL にリンクの見た目を付けること", () => {
    expect(looksOf({ doc: "![https://example.com][ref]" })).toEqual([
      "mde-link https://example.com",
    ]);
  });

  test("画像を描く directive の行は、キャプションだけを残して、記法を隠すこと", () => {
    expect(
      looksOf({ doc: "::picture[**題**の文]{#abc}", drawings: DRAWINGS }),
    ).toEqual([
      "line mde-figure-line @0",
      "hide ::picture[",
      "hide ]{#abc}",
      "mde-strong **題**",
      "hide **",
      "hide **",
    ]);
  });

  test("キャプションの無い directive と、画像だけの段落は、行の全体を隠すこと", () => {
    expect(looksOf({ doc: "::picture{#abc}", drawings: DRAWINGS })).toEqual([
      "line mde-figure-line @0",
      "hide ::picture{#abc}",
    ]);
    expect(looksOf({ doc: "![図](https://example.com/a.png)" })).toEqual([
      "line mde-figure-line @0",
      "hide ![図](https://example.com/a.png)",
    ]);
  });

  test("途中で改行した、画像だけの段落は、どの行にも、同じ行の見た目を付けること", () => {
    expect(
      looksOf({ doc: "![図](\nhttps://example.com/a.png)" }).filter((look) =>
        look.startsWith("line "),
      ),
    ).toEqual(["line mde-figure-line @0", "line mde-figure-line @6"]);
  });

  test("選択が、画像の記法の行に触れている間は、記法を隠さないこと", () => {
    expect(
      looksOf({
        doc: "::picture[題]{#abc}\n後",
        drawings: DRAWINGS,
        cursor: 0,
      }),
    ).toEqual(["line mde-figure-line @0"]);
  });

  test("描き方を渡していない名前の directive には、見た目を付けないこと", () => {
    expect(
      looksOf({ doc: "::video[**題**]{#abc}", drawings: DRAWINGS }),
    ).toEqual([]);
  });

  test("見た目を作る範囲の外の行には、見た目を付けないこと", () => {
    expect(looksOf({ doc: "> 一\n> 二\n> 三", until: 3 })).toEqual([
      "line mde-quote @0",
      "hide > ",
    ]);
  });
});
