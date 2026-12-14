import { describe, expect, test } from "bun:test";

import { imageBlock } from "../image-block";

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

  test("釣り合った角括弧(リンクなど)と、すでに escape した角括弧は、そのまま残す", () => {
    expect(imageBlock(ID, "[港](https://example.com) の朝 \\] と \\[")).toBe(
      `::image[[港](https://example.com) の朝 \\] と \\[]{#${ID}}`,
    );
  });

  test("釣り合わない角括弧は escape し、[ ] を途中で閉じさせない", () => {
    expect(imageBlock(ID, "a ] b [ c")).toBe(`::image[a \\] b \\[ c]{#${ID}}`);
  });

  test("末尾の backslash は escape し、閉じる括弧を巻き込ませない", () => {
    expect(imageBlock(ID, "a\\")).toBe(`::image[a\\\\]{#${ID}}`);
  });
});
