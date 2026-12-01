import { EditorState } from "@codemirror/state";
import { describe, expect, test } from "bun:test";

import { markdownLanguage } from "../../editor/markdown-language";
import type { Look } from "../look";
import { planLooks } from "../plan-looks";

/** 見た目を作る本文と、カーソルの置き方。 */
type Scene = {
  /** 本文。 */
  readonly doc: string;
  /** カーソルの位置。 */
  readonly cursor?: number;
};

const describeLook = (look: Look, doc: string): string => {
  if (look.kind === "line") {
    return `line ${look.name} @${String(look.from)}`;
  }

  const text = doc.slice(look.from, look.to);

  return look.kind === "hide" ? `hide ${text}` : `${look.name} ${text}`;
};

const looksOf = ({ cursor, doc }: Scene): string[] => {
  const state = EditorState.create({
    doc,
    extensions: [markdownLanguage.extension],
    ...(cursor === undefined ? {} : { selection: { anchor: cursor } }),
  });

  return planLooks({
    state,
    ranges: [{ from: 0, to: doc.length }],
    focused: cursor !== undefined,
  }).map((look) => describeLook(look, doc));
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

  test("行き先を書いていない `[文字]` には、見た目を付けないこと", () => {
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

  test("脚注の参照に class を付けること", () => {
    expect(looksOf({ doc: "本文[^1]。" })).toEqual(["mde-footnote [^1]"]);
  });
});

describe("見出しの見た目", () => {
  test("見出しの行に class を付け、`#` と直後の空白を隠すこと", () => {
    expect(looksOf({ doc: "## 見出し\n\n本文" })).toEqual([
      "line mde-heading mde-heading-2 @0",
      "hide ## ",
    ]);
  });

  test("カーソルが見出しの行にあれば、`#` を隠さないこと", () => {
    expect(looksOf({ doc: "## 見出し\n\n本文", cursor: 6 })).toEqual([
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
    expect(looksOf({ doc: "見出し\n===\n\n本文" })).toEqual([
      "line mde-heading mde-heading-1 @0",
      "hide ===",
    ]);
  });
});
