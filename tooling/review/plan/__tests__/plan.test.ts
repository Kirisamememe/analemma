import { describe, expect, test } from "bun:test";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

import { resolveDiffRange } from "../../range";
import { planArchitectureReview } from "../plan";

const SCRIPT = join(import.meta.dirname, "../plan.ts");

const runGit = (cwd: string, args: readonly string[]): string => {
  const result = spawnSync("git", [...args], { cwd, encoding: "utf8" });

  if (result.status !== 0) {
    throw new Error(`git ${args.join(" ")} が失敗した:${result.stderr}`);
  }

  return result.stdout.trim();
};

const writeAt = (full: string, content: string): void => {
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, content);
};

const withTempRepo = (fn: (cwd: string, base: string) => void): void => {
  const cwd = mkdtempSync(join(tmpdir(), "analemma-review-plan-"));

  try {
    runGit(cwd, ["init", "-b", "main"]);
    runGit(cwd, ["config", "user.name", "Test"]);
    runGit(cwd, ["config", "user.email", "test@example.com"]);
    writeAt(
      join(cwd, "apps/admin/src/features/tags/a.ts"),
      "export const a = 1;\n",
    );
    writeAt(join(cwd, "packages/client/src/b.ts"), "export const b = 1;\n");
    runGit(cwd, ["add", "-A"]);
    runGit(cwd, ["commit", "-m", "initial"]);

    const base = runGit(cwd, ["rev-parse", "HEAD"]);

    fn(cwd, base);
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
};

describe("実 git リポジトリに対する planArchitectureReview と resolveDiffRange", () => {
  test("既存1ファイルの小規模修正は skip、リネーム移動によるワークスペース跨ぎは full になること", () => {
    withTempRepo((cwd, base) => {
      writeAt(
        join(cwd, "apps/admin/src/features/tags/a.ts"),
        "export const a = 2;\n",
      );
      runGit(cwd, ["add", "-A"]);
      runGit(cwd, ["commit", "-m", "small edit"]);

      const smallHead = runGit(cwd, ["rev-parse", "HEAD"]);

      expect(
        planArchitectureReview(cwd, { base, head: smallHead }),
      ).toMatchObject({ tier: "skip", maxRounds: 0, productFileCount: 1 });

      runGit(cwd, [
        "mv",
        "packages/client/src/b.ts",
        "apps/admin/src/features/tags/b.ts",
      ]);
      runGit(cwd, ["commit", "-m", "move across workspaces"]);

      const movedHead = runGit(cwd, ["rev-parse", "HEAD"]);

      expect(
        planArchitectureReview(cwd, { base, head: movedHead }),
      ).toMatchObject({
        tier: "full",
        maxRounds: 2,
        workspaces: ["apps/admin", "packages/client"],
      });
    });
  });

  test("detached HEAD で --head に SHA を渡しても解決でき、空差分は hasDiff: false になること", () => {
    withTempRepo((cwd, base) => {
      runGit(cwd, ["checkout", "--detach", base]);

      expect(resolveDiffRange(cwd, { base, head: base })).toEqual({
        base,
        head: base,
        hasDiff: false,
      });
    });
  });

  test("CLI で --base が未指定のときは終了コード 2 で失敗し、空差分は終了コード 0 で skip を出すこと", () => {
    const missingBase = spawnSync("bun", [SCRIPT], { encoding: "utf8" });

    expect(missingBase.status).toBe(2);

    const sameHead = spawnSync(
      "bun",
      [SCRIPT, "--base", "HEAD", "--head", "HEAD"],
      { encoding: "utf8" },
    );

    expect(sameHead.status).toBe(0);
    expect(sameHead.stdout).toContain("skip");
  });
});
