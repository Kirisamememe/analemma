import { EditorState } from "@codemirror/state";
import { describe, expect, test } from "bun:test";

import { markdownLanguage } from "../../../editor/markdown-language";
import { collectDefinitions } from "../definitions";
import type { Look } from "../look";
import { planLooks } from "../plan-looks";

/** 見た目を作る本文と、カーソルの置き方。 */
type Scene = {
  /** 本文。 */
  readonly doc: string;
  /** カーソルの位置。 */
  readonly cursor?: number;
  /** 範囲を選ぶときの、選択の終わりの位置。 */
  readonly head?: number;
  /** 見た目を作る範囲の終わり。 */
  readonly until?: number;
};

const describeLook = (look: Look, doc: string): string => {
  if (look.kind === "line") {
    return `line ${look.name} @${String(look.from)}`;
  }

  const text = doc.slice(look.from, look.to);

  if (look.kind === "widget") {
    const state =
      look.widget.type === "task" ? `:${String(look.widget.checked)}` : "";

    return `widget ${look.widget.type}${state} ${text}`;
  }

  return look.kind === "hide" ? `hide ${text}` : `${look.name} ${text}`;
};

const stateOf = ({ cursor, doc, head }: Scene): EditorState =>
  EditorState.create({
    doc,
    extensions: [markdownLanguage.extension],
    ...(cursor === undefined
      ? {}
      : { selection: { anchor: cursor, head: head ?? cursor } }),
  });

const looksOf = (scene: Scene): string[] => {
  const state = stateOf(scene);

  return planLooks({
    state,
    ranges: [{ from: 0, to: scene.until ?? scene.doc.length }],
    focused: scene.cursor !== undefined,
    definitions: collectDefinitions(state),
  }).map((look) => describeLook(look, scene.doc));
};

describe("行の中の記法の見た目", () => {
  test("強調・斜体・打ち消し線・行内のコードに class を付け、記号を隠すこと", () => {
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

  test("行内のコードの中の記法は、読まないこと", () => {
    expect(looksOf({ doc: "`**a**`" })).toEqual([
      "mde-code `**a**`",
      "hide `",
      "hide `",
    ]);
  });

  test("行き先を書いたリンクは、文字に class を付け、角括弧と行き先を隠すこと", () => {
    expect(looksOf({ doc: "[文字](https://example.com)の後" })).toEqual([
      "mde-link 文字",
      "hide [",
      "hide ](https://example.com)",
    ]);
  });

  test("行き先が空のリンクも、文字に class を付けること", () => {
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

  test("行き先の途中で改行したリンクは、隠す範囲を、行ごとに分けること", () => {
    expect(looksOf({ doc: "[文字](\nhttps://example.com)" })).toEqual([
      "mde-link 文字",
      "hide [",
      "hide ](",
      "hide https://example.com)",
    ]);
  });

  test("角括弧の中に URL があるだけの記述を、行き先のあるリンクとして読まないこと", () => {
    expect(
      looksOf({ doc: "[参考: https://example.com] と [a@example.com]" }),
    ).toEqual(["mde-link https://example.com", "mde-link a@example.com"]);
  });

  test("文字の中に URL がある、行き先を書いたリンクは、URL に、リンクの class を重ねないこと", () => {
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

  test("文字が空か、空白だけの、参照の形のリンクは、定義があっても、見た目を付けず、記号も隠さないこと", () => {
    expect(
      looksOf({ doc: "[a]: https://example.com\n[][a] と [ ][a]" }),
    ).toEqual([]);
  });

  test("名前の途中で改行した、参照の形のリンクは、隠す範囲を、行ごとに分けること", () => {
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

  test("引用の中の、字下げのコードと、行をまたぐ行内のコードも、2行目の `>` を隠すこと", () => {
    expect(looksOf({ doc: ">     code\n>     more" })).toEqual([
      "line mde-quote @0",
      "line mde-quote @11",
      "hide > ",
      "line mde-codeblock mde-codeblock-first @0",
      "line mde-codeblock mde-codeblock-last @11",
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
    expect(looksOf({ doc: "- 一\n* 二" })).toEqual([
      "widget bullet -",
      "widget bullet *",
    ]);
  });

  test("カーソルが触れている箇条書きの記号と、番号つきの箇条書きの番号は、そのまま出すこと", () => {
    expect(looksOf({ doc: "- 一\n\n1. 二", cursor: 1 })).toEqual([
      "line mde-blank @4",
    ]);
  });

  test("タスクリストは、箇条書きの記号を隠し、`[ ]` をチェックボックスに置き換えること", () => {
    expect(looksOf({ doc: "- [x] 済\n- [ ] 未" })).toEqual([
      "hide - ",
      "widget task:true [x]",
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

  test("字下げのコードの行に class を付けること", () => {
    expect(looksOf({ doc: "    code\n    more" })).toEqual([
      "line mde-codeblock mde-codeblock-first @0",
      "line mde-codeblock mde-codeblock-last @9",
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

  test("見た目を作る範囲の外の行には、見た目を付けないこと", () => {
    expect(looksOf({ doc: "> 一\n> 二\n> 三", until: 3 })).toEqual([
      "line mde-quote @0",
      "hide > ",
    ]);
  });
});
