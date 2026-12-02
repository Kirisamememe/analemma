import { describe, expect, test } from "bun:test";

import { createMarkdownParser } from "../../../create-markdown";

const markdown = createMarkdownParser();

const phrases = (source: string) => {
  const [first] = markdown.parse(source).tree.children;

  return first?.type === "paragraph" ? first.children : [];
};

describe("行の中の記法", () => {
  test("ドメインの後ろの疑問符は、自動リンクの外に置くこと", () => {
    expect(phrases("https://example.org?q=1")).toMatchObject([
      { type: "link", url: "https://example.org" },
      { type: "text", value: "?q=1" },
    ]);
  });

  test("www とメールアドレスの自動リンクに行き先を補うこと", () => {
    expect(phrases("www.example.org と <a@example.org>")).toMatchObject([
      { type: "link", url: "http://www.example.org" },
      { type: "text", value: " と " },
      { type: "link", url: "mailto:a@example.org" },
    ]);
  });

  test("参照の定義が無ければ、角括弧を残し、中の強調と URL を読むこと", () => {
    expect(phrases("[**題** https://example.org]")).toMatchObject([
      { type: "text", value: "[" },
      { type: "strong" },
      { type: "text", value: " " },
      { type: "link", url: "https://example.org" },
      { type: "text", value: "]" },
    ]);
  });

  test("行き先があるリンクの文字の中の URL に、リンクを重ねないこと", () => {
    expect(
      phrases("[http://label.example](<other&amp;site> '書名')"),
    ).toMatchObject([
      {
        type: "link",
        url: "other&site",
        title: "書名",
        children: [{ type: "text", value: "http://label.example" }],
      },
    ]);
  });

  test("文字参照と escape を解き、画像の alt の中の強調から文字を取ること", () => {
    expect(
      phrases('a&amp;b\\*![**港**と&amp;](<image.png> "朝")'),
    ).toMatchObject([
      { type: "text", value: "a&b*" },
      { type: "image", alt: "港と&", url: "image.png", title: "朝" },
    ]);
  });

  test("定義が後ろにある参照と脚注を読み、無いものは文字にすること", () => {
    expect(phrases("[A][] [^1] [^2]\n\n[a]: <url>\n\n[^1]: 注")).toMatchObject([
      { type: "linkReference", identifier: "a", referenceType: "collapsed" },
      { type: "text", value: " " },
      { type: "footnoteReference", identifier: "1" },
      { type: "text", value: " [^2]" },
    ]);
  });

  test("箇条書きと引用の中の改行に続く字下げを、段落の文字にしないこと", () => {
    const [quote] = markdown.parse("> - 甲\n>   乙  \n>   丙").tree.children;

    expect(quote).toMatchObject({
      type: "blockquote",
      children: [
        {
          type: "list",
          children: [
            {
              type: "listItem",
              children: [
                {
                  type: "paragraph",
                  children: [
                    { type: "text", value: "甲\n乙" },
                    { type: "break" },
                    { type: "text", value: "丙" },
                  ],
                },
              ],
            },
          ],
        },
      ],
    });
  });
});

test("引用をまたぐ参照名には、引用の記号とその字下げを含めないこと", () => {
  const [definition, quote] = markdown.parse(
    "[foo bar]: /u\n\n> [a][foo\n> bar]",
  ).tree.children;

  expect(definition).toMatchObject({ type: "definition", label: "foo bar" });
  expect(quote).toMatchObject({
    type: "blockquote",
    children: [
      {
        type: "paragraph",
        children: [
          { type: "linkReference", identifier: "foo bar", label: "foo\nbar" },
        ],
      },
    ],
  });
});

test("画像の alt の未定義参照では、どちらの角括弧でも文字参照を解くこと", () => {
  expect(
    phrases("![[A &amp; B][型番]](p.png) ![[型番][A &amp; B]](p.png)"),
  ).toMatchObject([
    { type: "image", alt: "[A & B][型番]" },
    { type: "text", value: " " },
    { type: "image", alt: "[型番][A & B]" },
  ]);
});
