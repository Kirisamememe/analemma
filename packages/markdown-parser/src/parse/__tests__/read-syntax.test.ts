import { describe, expect, test } from "bun:test";

import { readSyntax } from "../read-syntax";

const blocksOf = (source: string): string[] =>
  readSyntax(source).children.map((node) => node.type);

const phrasesOf = (source: string): string[] => {
  const [first] = readSyntax(source).children;

  return first?.type === "paragraph"
    ? first.children.map((node) =>
        "value" in node ? `${node.type}:${node.value}` : node.type,
      )
    : [];
};

describe("GFM", () => {
  test("表を読むこと", () => {
    expect(blocksOf("| 名前 | 値 |\n| --- | --- |\n| a | 1 |")).toEqual([
      "table",
    ]);
  });

  test("脚注の参照と定義を読むこと", () => {
    const source = "本文[^1]。\n\n[^1]: 脚注の中身。";

    expect(blocksOf(source)).toEqual(["paragraph", "footnoteDefinition"]);
    expect(phrasesOf(source)).toEqual([
      "text:本文",
      "footnoteReference",
      "text:。",
    ]);
  });

  test("タスクリストのチェックの有無を読むこと", () => {
    const [list] = readSyntax("- [x] 済\n- [ ] 未").children;

    expect(
      list?.type === "list" ? list.children.map((item) => item.checked) : [],
    ).toEqual([true, false]);
  });

  test("`~~` で囲んだ文字を、打ち消し線として読むこと", () => {
    expect(phrasesOf("これは~~消す~~文")).toEqual([
      "text:これは",
      "delete",
      "text:文",
    ]);
  });

  test("`~` 1つで挟まれた文字を、打ち消し線にしないこと", () => {
    const source = "10~20人、30~40人";

    expect(phrasesOf(source)).toEqual([`text:${source}`]);
  });

  test("URL を、山括弧が無くてもリンクとして読むこと", () => {
    expect(phrasesOf("出典は https://example.com/a です")).toEqual([
      "text:出典は ",
      "link",
      "text: です",
    ]);
  });

  test("URL の後ろに、空白を置かずに続けた和文を、URL の一部として読むこと", () => {
    const [paragraph] = readSyntax(
      "出典はhttps://example.com/aを参照",
    ).children;

    expect(
      paragraph?.type === "paragraph" ? paragraph.children[1] : undefined,
    ).toMatchObject({ type: "link", url: "https://example.com/aを参照" });
  });
});

describe("和文の約物やリンクに隣り合う記号", () => {
  test.each([
    "**「強調」**する",
    "これは**「強調」**です",
    "**強調。**次の文",
    "文**(補足)**文",
    "**[リンク](https://example.com)**も",
    "**`code`**と書く",
  ])("「%s」の `**` を、強い強調として読むこと", (source) => {
    const phrases = phrasesOf(source);

    expect(phrases).toContain("strong");
    expect(phrases.filter((phrase) => phrase.includes("*"))).toEqual([]);
  });

  test("`*` 1つで囲んだ文字も、強調として読むこと", () => {
    expect(phrasesOf("*「強調」*する")).toEqual(["emphasis", "text:する"]);
  });

  test.each([
    "~~「消す」~~する",
    "~~[リンク](https://example.com)~~も",
    "~~`code`~~と書く",
  ])("「%s」の `~~` を、打ち消し線として読むこと", (source) => {
    const phrases = phrasesOf(source);

    expect(phrases).toContain("delete");
    expect(phrases.filter((phrase) => phrase.includes("~"))).toEqual([]);
  });

  test("強調の位置が、記号を含む範囲を指すこと", () => {
    const source = "これは**「強調」**です";
    const [paragraph] = readSyntax(source).children;

    const strong =
      paragraph?.type === "paragraph" ? paragraph.children[1] : undefined;

    expect(
      source.slice(
        strong?.position?.start.offset,
        strong?.position?.end.offset,
      ),
    ).toBe("**「強調」**");
  });

  test("和文でない文字の間では、約物のすぐ外の `**` を、強調にしないこと", () => {
    const source = "**a.**b";

    expect(phrasesOf(source)).toEqual([`text:${source}`]);
  });

  test("絵文字のすぐ外が半角の英数字のとき、`**` を、強調にしないこと", () => {
    const source = "**発売決定🎉**2026年春";

    expect(phrasesOf(source)).toEqual([`text:${source}`]);
  });

  test.each(["**発売決定🎉**です", "**発売決定🎉** 2026年春"])(
    "絵文字のすぐ外が和文の文字か空白の「%s」を、強い強調として読むこと",
    (source) => {
      expect(phrasesOf(source)).toContain("strong");
    },
  );

  test("絵文字のすぐ外が半角の英数字のとき、`~~` を、打ち消し線にしないこと", () => {
    const source = "~~受付中📢~~12月1日から";

    expect(phrasesOf(source)).toEqual([`text:${source}`]);
  });

  test.each(["~~受付中📢~~です", "~~受付中📢~~ 12月1日から"])(
    "絵文字のすぐ外が和文の文字か空白の「%s」を、打ち消し線として読むこと",
    (source) => {
      expect(phrasesOf(source)).toContain("delete");
    },
  );

  test("文字に挟まれた `__` を、強調にしないこと", () => {
    const source = "これは__強調__です";

    expect(phrasesOf(source)).toEqual([`text:${source}`]);
  });
});

describe("文の途中の directive", () => {
  test.each([
    "Note:this は directive ではない。",
    "時刻は 12:30pm から 13:00 まで。",
    "原因:設定の誤り",
    "うれしい :smile: です",
    '本文に :abbr[HTML]{title="HyperText"} を置く。',
    "前 ::image{#a} 後",
  ])("「%s」を、書いた文字のまま読むこと", (source) => {
    expect(phrasesOf(source)).toEqual([`text:${source}`]);
  });
});

describe("ブロックの directive", () => {
  test("行の初めの `::名前` を、leaf の directive として読むこと", () => {
    const [directive] = readSyntax("::image{#a}").children;

    expect(directive).toMatchObject({
      type: "leafDirective",
      name: "image",
      attributes: { id: "a" },
    });
  });

  test("leaf の directive の `[ ]` の中を、Markdown として読むこと", () => {
    const [directive] = readSyntax("::image[港の**朝**]{#a}").children;

    expect(
      directive?.type === "leafDirective"
        ? directive.children.map((node) => node.type)
        : [],
    ).toEqual(["text", "strong"]);
  });

  test("container の開始行と終了行の間にある段落を独立して読むこと", () => {
    expect(readSyntax(":::note\n本文\n:::").children).toMatchObject([
      { type: "containerDirective", name: "note", children: [] },
      { type: "paragraph", children: [{ type: "text", value: "本文" }] },
      { type: "paragraph", children: [{ type: "text", value: ":::" }] },
    ]);
  });

  test("名前の前に空白がある開始行を段落の文字として読むこと", () => {
    expect(readSyntax("::: tip\n本文\n:::").children).toMatchObject([
      {
        type: "paragraph",
        children: [{ type: "text", value: "::: tip\n本文" }],
      },
      { type: "paragraph", children: [{ type: "text", value: ":::" }] },
    ]);
  });
});

describe("読まない記法", () => {
  test("frontmatter を、メタデータとして読まず、水平線と見出しとして読むこと", () => {
    expect(blocksOf("---\ntitle: 夏\n---\n\n本文")).toEqual([
      "thematicBreak",
      "heading",
      "paragraph",
    ]);
  });

  test("数式とハイライトを、書いた文字のまま読むこと", () => {
    const source = "$a^2$ と ==大事== と H~2~O";

    expect(phrasesOf(source)).toEqual([`text:${source}`]);
  });
});

describe("先頭の BOM", () => {
  test("BOM の後ろの行を、行の初めから書いたものとして読むこと", () => {
    expect(blocksOf("\uFEFF# 見出し\n\n本文")).toEqual([
      "heading",
      "paragraph",
    ]);
  });

  test("位置が、BOM を含む本文の文字列の中の位置を指すこと", () => {
    const source = "\uFEFF# 見出し\n\n::image{#a}";

    expect(
      readSyntax(source).children.map(({ position }) =>
        source.slice(position?.start.offset, position?.end.offset),
      ),
    ).toEqual(["# 見出し", "::image{#a}"]);
  });

  test("1行目の列を、BOM の分だけ後ろにすること", () => {
    const [heading, paragraph] = readSyntax("\uFEFF# 見出し\n\n本文").children;

    expect(heading?.position?.start).toEqual({ line: 1, column: 2, offset: 1 });
    expect(paragraph?.position?.start).toEqual({
      line: 3,
      column: 1,
      offset: 8,
    });
  });
});

describe("編集と公開で共有する本文の文法", () => {
  test("番号付き項目の中に置いた番号を、入れ子の項目として読むこと", () => {
    const [list] = readSyntax("1. a\n   2. b").children;
    expect(list).toMatchObject({
      type: "list",
      children: [
        { children: [{ type: "paragraph" }, { type: "list", start: 2 }] },
      ],
    });
  });

  test.each(["\n", "\r", "\r\n"])(
    "改行が %j の表で、最後のセルの元の位置を保つこと",
    (newline) => {
      const source = ["| a | b |", "| --- | --- |", "| c | d |"].join(newline);
      const [table] = readSyntax(source).children;

      const cell =
        table?.type === "table"
          ? table.children.at(-1)?.children.at(-1)
          : undefined;

      const value = cell?.children[0];
      expect(value).toMatchObject({
        type: "text",
        value: "d",
        position: {
          start: { line: 3, column: 7, offset: source.lastIndexOf("d") },
          end: { line: 3, column: 8, offset: source.lastIndexOf("d") + 1 },
        },
      });
    },
  );
});
