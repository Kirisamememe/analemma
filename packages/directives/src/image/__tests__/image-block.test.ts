import { describe, expect, test } from "bun:test";

import { createMarkdown, toHtml } from "@analemma/markdown-html";

import { imageBlock } from "../image-block";
import { imageDirective } from "../image-directive";

const ID = "019b0000-0000-7000-8000-000000000001";

describe("imageBlock", () => {
  test("キャプションが空か空白だけなら、ID だけの directive にする", () => {
    expect(imageBlock(ID, "")).toBe(`::image{#${ID}}`);
    expect(imageBlock(ID, "  \n ")).toBe(`::image{#${ID}}`);
  });

  test("キャプションは前後の空白を除き、改行を空白1つにして [ ] に入れる", () => {
    expect(imageBlock(ID, "  港の朝。\n 灯りが残る ")).toBe(
      `::image[港の朝。 灯りが残る]{#${ID}}`,
    );
  });

  test("対応の取れた角括弧(リンクなど)と、すでに escape した角括弧は、そのまま残す", () => {
    expect(imageBlock(ID, "[港](https://example.com) の朝 \\] と \\[")).toBe(
      `::image[[港](https://example.com) の朝 \\] と \\[]{#${ID}}`,
    );
  });

  test("対応する相手の無い角括弧は escape し、[ ] を途中で閉じさせない", () => {
    expect(imageBlock(ID, "a ] b [ c")).toBe(`::image[a \\] b \\[ c]{#${ID}}`);
  });

  test("末尾の backslash は escape し、閉じる括弧を巻き込ませない", () => {
    expect(imageBlock(ID, "a\\")).toBe(`::image[a\\\\]{#${ID}}`);
  });
});

describe("作った directive の解析", () => {
  const image = { src: "/a.avif", width: 3, height: 2, alt: "" };

  const missing = { ...image, src: "/missing.svg" };

  const markdown = createMarkdown({
    directives: [imageDirective({ images: new Map([[ID, image]]), missing })],
  });

  test.each([
    { label: "キャプションが無い", caption: "", expected: "" },
    {
      label: "強調",
      caption: "港の**朝**",
      expected: "港の<strong>朝</strong>",
    },
    {
      label: "リンク",
      caption: "[港](/harbor) の朝",
      expected: '<a href="/harbor">港</a> の朝',
    },
    {
      label: "対応する相手の無い角括弧",
      caption: "a ] b [ c",
      expected: "a ] b [ c",
    },
    { label: "末尾の backslash", caption: "a\\", expected: "a\\" },
    { label: "改行", caption: "港の\n朝", expected: "港の 朝" },
    { label: "波括弧", caption: "港{#other}", expected: "港{#other}" },
  ])(
    "$label のキャプションでも、ID の画像と入力したキャプションに読み戻せる",
    ({ caption, expected }) => {
      const document = markdown.parse(imageBlock(ID, caption));

      const figcaption =
        expected === "" ? "" : `<figcaption>${expected}</figcaption>`;

      expect(markdown.findIssues(document)).toEqual([]);
      expect(toHtml(markdown.render(document))).toBe(
        `<figure><img src="/a.avif" width="3" height="2" alt="" loading="lazy" decoding="async">${figcaption}</figure>`,
      );
    },
  );
});
