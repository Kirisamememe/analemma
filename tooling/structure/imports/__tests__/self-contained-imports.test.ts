import { describe, expect, test } from "bun:test";

import { findOutwardImports } from "../self-contained-imports";

const SYNTAX = "packages/markdown-parser/src/syntax";

describe("外を import しないフォルダからの import", () => {
  test("フォルダの外を指す import と re-export を見つけること", () => {
    expect(
      findOutwardImports({
        path: `${SYNTAX}/inline/references.ts`,
        text: [
          'import { manuscriptOf } from "../../parse/context";',
          'export { readTable } from "../../parse/blocks/table";',
        ].join("\n"),
      }),
    ).toEqual([
      "packages/markdown-parser/src/parse/context",
      "packages/markdown-parser/src/parse/blocks/table",
    ]);
  });

  test("フォルダの中を指す import と、パッケージ名での import は数えないこと", () => {
    expect(
      findOutwardImports({
        path: `${SYNTAX}/inline/references.ts`,
        text: [
          'import { QUOTE_BLOCK } from "../blocks/block-quote";',
          'import { inlineParser } from "../inline-parser";',
          'import type { Tree } from "@lezer/common";',
        ].join("\n"),
      }),
    ).toEqual([]);
  });

  test("名前がフォルダの名前で始まるだけの、隣のフォルダを数えること", () => {
    expect(
      findOutwardImports({
        path: `${SYNTAX}/markdown-syntax.ts`,
        text: 'import { x } from "../syntax-tools/x";',
      }),
    ).toEqual(["packages/markdown-parser/src/syntax-tools/x"]);
  });

  test("テストのファイルは、フォルダの外を import できること", () => {
    expect(
      findOutwardImports({
        path: `${SYNTAX}/__tests__/inline-syntax.test.ts`,
        text: 'import { createMarkdownParser } from "../../create-markdown";',
      }),
    ).toEqual([]);
  });

  test("ほかのフォルダのファイルは、検査しないこと", () => {
    expect(
      findOutwardImports({
        path: "packages/markdown-parser/src/parse/read-syntax.ts",
        text: 'import { markdownSyntax } from "../syntax/markdown-syntax";',
      }),
    ).toEqual([]);
  });
});
