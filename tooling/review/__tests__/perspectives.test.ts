import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

import { PERSPECTIVES } from "../perspectives";

const PROMPTS = join(import.meta.dirname, "../prompts");

describe("観点の prompt", () => {
  test.each(PERSPECTIVES.map(({ id }) => id))(
    "観点 %s の prompt に、見る範囲・見ない範囲・重要度の基準があること",
    (id) => {
      const scope = readFileSync(join(PROMPTS, `${id}.md`), "utf8");

      expect(scope).toContain("## 見る範囲");
      expect(scope).toContain("## 見ない範囲");
      expect(scope).toContain("## 重要度の基準");
    },
  );

  test.each(
    PERSPECTIVES.map(({ id }) => id).filter((id) => id !== "accessibility"),
  )(
    "アクセシビリティ以外の観点 %s の prompt で、アクセシビリティ・フォーカス・キーボード操作の指摘を禁止していること",
    (id) => {
      const scope = readFileSync(join(PROMPTS, `${id}.md`), "utf8");

      expect(scope).toContain("アクセシビリティ周りの指摘は絶対禁止");
      expect(scope).toContain("フォーカス");
      expect(scope).toContain("キーボード操作");
    },
  );

  test("どの観点にも共通の prompt に、スクリプトが読む判定の行の形が2つともあること", () => {
    const rules = readFileSync(join(PROMPTS, "common.md"), "utf8");

    expect(rules).toContain("`VERDICT: LGTM`");
    expect(rules).toContain("`VERDICT: CHANGES_REQUESTED`");
  });
});
