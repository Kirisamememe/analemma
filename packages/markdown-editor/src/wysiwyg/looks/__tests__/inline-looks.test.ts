import { describe, expect, test } from "bun:test";

import { looksOf } from "../../../testing/look-scenes";
import { publicTreeOf } from "../../../testing/public-tree";

describe("インライン記法の見た目", () => {
  test("ドメインの直後の query・fragment、ポート、日本語ドメインまで公開用の構文木と同じ範囲をリンクとして表示すること", () => {
    const urls = [
      "https://example.com?x=1",
      "https://example.com#top",
      "http://localhost:3000",
      "https://git@github.com/org/repo",
      "https://例え.テスト/記事",
      "HTTPS://EXAMPLE.COM/path#here",
    ];

    for (const url of urls) {
      const source = `前 ${url} 後`;
      expect(looksOf({ doc: source })).toEqual([`mde-link ${url}`]);
      expect(publicTreeOf(source)).toMatchObject({
        children: [
          {
            children: [
              { type: "text", value: "前 " },
              { type: "link", children: [{ type: "text", value: url }] },
              { type: "text", value: " 後" },
            ],
          },
        ],
      });
    }
  });

  test("強調・斜体・取り消し線・インラインコードに class を付け、記号を隠すこと", () => {
    expect(looksOf({ doc: "**太字**と*斜体*と~~消す~~と`code`" })).toEqual([
      "mde-strong **太字**",
      "hide **",
      "hide **",
      "mde-emphasis *斜体*",
      "hide *",
      "hide *",
      "mde-strike ~~消す~~",
      "hide ~~",
      "hide ~~",
      "mde-code `code`",
      "hide `",
      "hide `",
    ]);
  });

  test("カーソルが触れている記法は、記号を隠さないこと", () => {
    expect(looksOf({ doc: "**太字**と*斜体*", cursor: 3 })).toEqual([
      "mde-strong **太字**",
      "mde-emphasis *斜体*",
      "hide *",
      "hide *",
    ]);
  });

  test("フォーカスが無ければ、選択の位置にあっても、記号を隠すこと", () => {
    expect(looksOf({ doc: "**太字**" })).toEqual([
      "mde-strong **太字**",
      "hide **",
      "hide **",
    ]);
  });

  test("入れ子の強調は、それぞれの記号を隠すこと", () => {
    expect(looksOf({ doc: "***両方***" })).toEqual([
      "mde-emphasis ***両方***",
      "hide *",
      "hide *",
      "mde-strong **両方**",
      "hide **",
      "hide **",
    ]);
  });

  test("インラインコードの中の記法は、読まないこと", () => {
    expect(looksOf({ doc: "`**a**`" })).toEqual([
      "mde-code `**a**`",
      "hide `",
      "hide `",
    ]);
  });

  test("リンク先を直接書いたリンクは、文字に class を付け、角括弧とリンク先を隠すこと", () => {
    expect(looksOf({ doc: "[文字](https://example.com)の後" })).toEqual([
      "mde-link 文字",
      "hide [",
      "hide ](https://example.com)",
    ]);
  });

  test("リンク先が空のリンクも、文字に class を付けること", () => {
    expect(looksOf({ doc: "[文字]()" })).toEqual([
      "mde-link 文字",
      "hide [",
      "hide ]()",
    ]);
  });

  test("文字が空のリンクと、空白だけのリンクには、見た目を付けず、記号も隠さないこと", () => {
    expect(
      looksOf({
        doc: "[](https://example.com) と [ ](https://example.com) と []()",
      }),
    ).toEqual([]);
  });

  test("リンク先の途中で改行したリンクは、隠す範囲を、行ごとに分けること", () => {
    expect(looksOf({ doc: "[文字](\nhttps://example.com)" })).toEqual([
      "mde-link 文字",
      "hide [",
      "hide ](",
      "hide https://example.com)",
    ]);
  });

  test("角括弧の中に URL があるだけの記述を、リンク先のあるリンクとして読まないこと", () => {
    expect(
      looksOf({ doc: "[参考: https://example.com] と [a@example.com]" }),
    ).toEqual(["mde-link https://example.com", "mde-link a@example.com"]);
  });

  test("文字の中に URL がある、リンク先を直接書いたリンクは、URL に、リンクの class を重ねないこと", () => {
    expect(
      looksOf({ doc: "[参考: https://example.com](https://example.org)" }),
    ).toEqual([
      "mde-link 参考: https://example.com",
      "hide [",
      "hide ](https://example.org)",
    ]);
  });

  test("定義の無い `[文字]` と `[文字][名前]` には、見た目を付けないこと", () => {
    expect(looksOf({ doc: "配列[0]と[文字][名前]" })).toEqual([]);
  });

  test("URL と、山括弧で囲んだ URL に、リンクの class を付けること", () => {
    expect(
      looksOf({ doc: "https://example.com/a と <https://example.com/b>" }),
    ).toEqual([
      "mde-link https://example.com/a",
      "hide <",
      "hide >",
      "mde-link https://example.com/b",
    ]);
  });

  test("定義のある脚注の参照にだけ、class を付けること", () => {
    expect(looksOf({ doc: "本文[^1]と[^無い]。\n[^1]: 注" })).toEqual([
      "mde-footnote [^1]",
    ]);
  });

  test("文字が空か空白だけの参照リンクは、定義があっても見た目を付けず、記号も隠さないこと", () => {
    expect(
      looksOf({ doc: "[a]: https://example.com\n[][a] と [ ][a]" }),
    ).toEqual([]);
  });

  test("名前の途中で改行した参照リンクは、隠す範囲を行ごとに分けること", () => {
    expect(
      looksOf({ doc: "[foo bar]: https://example.com\n[文字][foo\nbar]" }),
    ).toEqual(["mde-link 文字", "hide [", "hide ][foo", "hide bar]"]);
  });

  test("引用の中で、行をまたいで書いた名前は、引用の記号を除いて、定義の名前と比べること", () => {
    expect(
      looksOf({ doc: "[foo bar]: https://example.com\n\n> [foo\n> bar]" }),
    ).toContain("mde-link foo\n> bar");
    expect(
      looksOf({
        doc: "> [foo\n> bar]: https://example.com\n\n[文字][foo bar]",
      }),
    ).toContain("mde-link 文字");
  });

  test("定義のある `[文字]` と `[文字][名前]` にだけ、リンクの class を付け、角括弧と名前を隠すこと", () => {
    expect(
      looksOf({ doc: "[a]: https://example.com\n[a] と [文字][A] と [b]" }),
    ).toEqual([
      "mde-link a",
      "hide [",
      "hide ]",
      "mde-link 文字",
      "hide [",
      "hide ][A]",
    ]);
  });
});

describe("見た目を作る範囲と選択", () => {
  test("見た目を作る範囲の外の記法には、見た目を付けないこと", () => {
    expect(looksOf({ doc: "**a**\n**b**", until: 5 })).toEqual([
      "mde-strong **a**",
      "hide **",
      "hide **",
    ]);
  });

  test("範囲を選んだときは、選択に重なる記法の記号を、どれも隠さないこと", () => {
    expect(looksOf({ doc: "**a** *b* `c`", cursor: 2, head: 7 })).toEqual([
      "mde-strong **a**",
      "mde-emphasis *b*",
      "mde-code `c`",
      "hide `",
      "hide `",
    ]);
  });
});
