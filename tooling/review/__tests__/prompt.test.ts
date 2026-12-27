import { describe, expect, test } from "bun:test";

import { PERSPECTIVES } from "../perspectives";
import { buildPrompt, type PromptMaterial } from "../prompt";

const [perspective] = PERSPECTIVES;

if (perspective === undefined) {
  throw new Error("観点が1つも無い");
}

const MATERIAL: PromptMaterial = {
  perspective,
  base: "phase/1",
  headBranch: "claude/pages",
  baseCommit: "1".repeat(40),
  headCommit: "2".repeat(40),
  paths: {
    tree: "/tmp/review/tree",
    diff: "/tmp/review/context/diff.patch",
    commits: "/tmp/review/context/commits.txt",
  },
  scope:
    "## 見る範囲\n\n- 観点ごとの範囲。\n\n## 見ない範囲\n\n- ほかの観点。\n",
  rules: "## 守ること\n\n- 共通の約束。\n\n## 出力の形\n\n最後の行の約束。\n",
  tradeOffs: [
    { path: "DECISIONS.md", body: "- **直下の件**:受け入れる。" },
    {
      path: "apps/server/DECISIONS.md",
      body: "- **server の件**:受け入れる。",
    },
  ],
};

describe("prompt を組み立てること", () => {
  test("観点ごとの範囲、「割り切ったこと」、共通の約束の順に並べ、出力の形で終えること", () => {
    const prompt = buildPrompt(MATERIAL);

    const order = [
      "## 見る範囲",
      "## 見ない範囲",
      "## 割り切ったこと",
      "## 守ること",
      "## 出力の形",
    ].map((heading) => prompt.indexOf(`\n${heading}\n`));

    expect(order.every((index) => index > 0)).toBe(true);
    expect(order).toEqual(order.toSorted((left, right) => left - right));
    expect(prompt).toEndWith("最後の行の約束。\n");
  });

  test("ブランチでなくコミットをレビューするときは、差分の範囲を SHA で示すこと", () => {
    const { baseCommit, headCommit } = MATERIAL;
    const prompt = buildPrompt({ ...MATERIAL, headBranch: undefined });

    expect(prompt).toContain(`git diff ${baseCommit}...${headCommit}`);
    expect(prompt).not.toContain("undefined");
  });
});

describe("2回目からの prompt を組み立てること", () => {
  const PREVIOUS = "3".repeat(40);

  const REREVIEW = {
    round: 1,
    previousHead: PREVIOUS,
    result: "/tmp/review/context/previous-result.md",
    decisions: "/tmp/review/context/previous-decisions.jsonl",
    fixes: {
      diff: "/tmp/review/context/fixes.patch",
      commits: "/tmp/review/context/fix-commits.txt",
    },
    rules: "## 前の回の指摘\n\n- 前の回の約束。\n",
  };

  test("前の回の結果・採否・直したコミットの場所を、「割り切ったこと」より前に書くこと", () => {
    const prompt = buildPrompt({ ...MATERIAL, rereview: REREVIEW });

    const beforeTradeOffs = prompt.slice(
      0,
      prompt.indexOf("## 割り切ったこと"),
    );

    expect(beforeTradeOffs).toContain(REREVIEW.result);
    expect(beforeTradeOffs).toContain(REREVIEW.decisions);
    expect(beforeTradeOffs).toContain(REREVIEW.fixes.diff);
    expect(beforeTradeOffs).toContain(REREVIEW.fixes.commits);
    expect(beforeTradeOffs).toContain(
      `git diff ${PREVIOUS} ${MATERIAL.headCommit}`,
    );
  });

  test("ブランチの全体を見るときは前の回の後に足したコミットを書かず、採否の記録が無ければそう書くこと", () => {
    const prompt = buildPrompt({
      ...MATERIAL,
      rereview: { ...REREVIEW, decisions: undefined, fixes: undefined },
    });

    expect(prompt).toContain(
      "- 前の回の指摘の採否:記録が無い\n\n## 前の回の指摘",
    );
    expect(prompt).not.toContain("前の回の後に足したコミット");
  });
});
