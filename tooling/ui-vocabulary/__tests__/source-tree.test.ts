import { describe, expect, test } from "bun:test";
import { join } from "node:path";

import { readSourceTree, SOURCE_ROOTS } from "../source-tree";

const ROOT = join(import.meta.dirname, "../../..");
const tree = readSourceTree(ROOT, "HEAD");

describe("コミットのソースを読むこと", () => {
  test("ui の package と管理画面の src の、テストと story を除いたスクリプトを読むこと", () => {
    expect(tree.files.length).toBeGreaterThan(0);

    for (const { path } of tree.files) {
      expect(SOURCE_ROOTS.some((root) => path.startsWith(`${root}/`))).toBe(
        true,
      );
      expect(path).toMatch(/\.tsx?$/v);
      expect(path).not.toMatch(/__tests__\/|\.stories\.tsx?$/v);
    }
  });

  test("ui の CSS の入口に、ui の中の `@import` を書き込み、`@source` を外すこと", () => {
    expect(tree.css).toContain('@import "tailwindcss";');
    expect(tree.css).toContain("@theme static {");
    expect(tree.css).not.toMatch(/@import "\.\//v);
    expect(tree.css).not.toMatch(/^@source /mv);
  });
});
