import { describe, expect, test } from "bun:test";

import { markdownSizes as sizes } from "@analemma/markdown-theme";

import { looksOf, plannedFor } from "../../../testing/look-scenes";

const DRAWINGS = [
  {
    name: "picture",
    figure: () => ({ src: "https://example.com/a.jpg", alt: "写真" }),
  },
];

describe("表と画像の見た目", () => {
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

  test("引用の中でも、選択が触れている表だけに、元の記法の行の高さを適用すること", () => {
    expect(looksOf({ doc: "| a |\n| - |\n\n後", cursor: 13 })).toEqual([
      "line mde-blank @12",
    ]);
    expect(
      looksOf({ doc: "> | a |\n> | - |", cursor: 3 }).filter((look) =>
        look.includes("mde-table"),
      ),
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
      look.kind === "line" && look.name === "mde-quote" ? [look.style] : [],
    );

    expect(lines).toHaveLength(3);
    expect(new Set(lines).size).toBe(1);
    expect(lines[0]?.match(/linear-gradient/gv)).toHaveLength(2);
  });

  test.each([
    "1. > ::picture[港]{#abc}\n   >\n   > | 題 |\n   > | --- |",
    "1. > 本文\n   >\n   > 続き",
  ])(
    "番号付きリストの中で空行を挟んでも、引用の線がつながること(%j)",
    (doc) => {
      const looks = plannedFor({ doc, drawings: DRAWINGS });

      const lines = looks.flatMap((look) =>
        look.kind === "line" &&
        look.name.includes("mde-quote") &&
        look.style !== undefined
          ? [look.style]
          : [],
      );

      expect(lines).toHaveLength(doc.split("\n").length);
      expect(new Set(lines).size).toBe(1);
    },
  );

  test("表の中身を編集中も、引用の外の記号と内側の番号を区別すること", () => {
    const doc = "- > 1. | a |\n  >    | - |\n  >    | b |";
    const looks = plannedFor({ doc, cursor: doc.indexOf("b") });

    expect(
      looks.flatMap((look) => (look.kind === "widget" ? [look.widget] : [])),
    ).toEqual([
      {
        type: "bullet",
        left: `calc(0 * ${sizes.quoteIndent} + 0 * ${sizes.listIndent})`,
      },
      {
        type: "number",
        number: 1,
        left: `calc(1 * ${sizes.quoteIndent} + 1 * ${sizes.listIndent})`,
      },
    ]);

    const header = looks.find(
      (look) =>
        look.kind === "line" && look.name === "mde-quote" && look.from === 0,
    );

    expect(header?.kind === "line" && header.style).toContain(
      `--mde-block-inset: calc(1 * ${sizes.quoteIndent} + 2 * ${sizes.listIndent})`,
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

  test("引用内の表、文中の画像、参照形式の画像の元の記法に、内側の強調を描かないこと", () => {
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
});
