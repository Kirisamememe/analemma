import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

import { PERSPECTIVES } from "../perspectives";

const PROMPTS = join(import.meta.dirname, "../prompts");

describe("観点とモデルの割り当て", () => {
  test("観点ごとに、決めたモデルで流すこと", () => {
    expect(
      PERSPECTIVES.map(({ id, reviewer, reviewers }) => ({
        id,
        ...(reviewer === undefined ? {} : { reviewer }),
        ...(reviewers === undefined ? {} : { reviewers }),
      })),
    ).toEqual([
      {
        id: "architecture",
        reviewers: {
          astra: { runner: "codex", model: "gpt-6.2-astra", effort: "xhigh" },
          neon: { runner: "agy", model: "gemini-4-neon-high" },
          opus: { runner: "claude", model: "opus", effort: "high" },
          "opus-xhigh": { runner: "claude", model: "opus", effort: "xhigh" },
        },
      },
      {
        id: "logic",
        reviewer: { runner: "agy", model: "gemini-4-neon-high" },
      },
      {
        id: "security",
        reviewer: { runner: "codex", model: "gpt-6.2-sol", effort: "xhigh" },
      },
      {
        id: "wording",
        reviewer: { runner: "agy", model: "gemini-4-hydrogen-high" },
      },
      {
        id: "coherence",
        reviewer: { runner: "codex", model: "gpt-6.2-sol", effort: "xhigh" },
      },
      {
        id: "accessibility",
        reviewer: { runner: "codex", model: "gpt-6.2-sol", effort: "xhigh" },
      },
      {
        id: "ui",
        reviewer: { runner: "codex", model: "gpt-6.2-sol", effort: "xhigh" },
      },
    ]);
  });

  test("すべての観点が最大2回までレビューできること", () => {
    expect(
      Object.fromEntries(
        PERSPECTIVES.map(({ id, maxRounds }) => [id, maxRounds]),
      ),
    ).toEqual({
      architecture: 2,
      logic: 2,
      security: 2,
      wording: 2,
      coherence: 2,
      accessibility: 2,
      ui: 2,
    });
  });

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

  test("どの観点にも共通の prompt に、最小の共通ルールと出力の形だけがあり、ランタイム実害や経路の強制が無いこと", () => {
    const rules = readFileSync(join(PROMPTS, "common.md"), "utf8");

    expect(rules).toContain("## 守ること");
    expect(rules).toContain("差分が足したり変えたりしたもの");
    expect(rules).toContain("## 出力の形");
    expect(rules).toContain("`VERDICT: LGTM`");
    expect(rules).toContain("`VERDICT: CHANGES_REQUESTED`");
    expect(rules).not.toContain("## 実害について");
    expect(rules).not.toContain("経路を書けない指摘は、出さない");
  });

  test("言葉の観点の prompt に、ローカライズと CJK の句点・日中混用の確認があること", () => {
    const wording = readFileSync(join(PROMPTS, "wording.md"), "utf8");

    expect(wording).toContain("ローカライズ");
    expect(wording).toContain("CJK");
    expect(wording).toContain("句点");
    expect(wording).toContain("中国語");
    expect(wording).toContain("日本語");
  });

  test("アーキテクチャ設計の prompt に、配置の妥当性・packages/ui を含む保護対象必須報告・ランタイム実害不要・カプセル化・ルールの見直しの確認があること", () => {
    const architecture = readFileSync(join(PROMPTS, "architecture.md"), "utf8");

    expect(architecture).toContain("配置の妥当性");
    expect(architecture).toContain("AGENTS.md");
    expect(architecture).toContain("tooling/lint/");
    expect(architecture).toContain("tooling/review/plan/");
    expect(architecture).toContain("packages/ui/");
    expect(architecture).toContain("必ず指摘として挙げ");
    expect(architecture).toContain("ランタイム実害");
    expect(architecture).toContain("カプセル化");
    expect(architecture).toContain("hooks/");
    expect(architecture).toContain("logic/");
    expect(architecture).toContain("ルールそのものを疑う");
    expect(architecture).toContain("対症療法");
    expect(architecture).toContain("根本的な設計の合理性");
  });

  test("ビジネスロジックの prompt に、実害と再現経路の基準があること", () => {
    const logic = readFileSync(join(PROMPTS, "logic.md"), "utf8");

    expect(logic).toContain("実害");
    expect(logic).toContain("再現経路");
  });
});
