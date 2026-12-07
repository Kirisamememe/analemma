import { describe, expect, test } from "bun:test";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

import { findProtectedPolicyPaths } from "../protected-policy-paths";

const SCRIPT = join(import.meta.dirname, "../protected-policy-paths.ts");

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
  const cwd = mkdtempSync(join(tmpdir(), "analemma-policy-"));

  try {
    runGit(cwd, ["init", "-b", "main"]);
    runGit(cwd, ["config", "user.name", "Test"]);
    runGit(cwd, ["config", "user.email", "test@example.com"]);
    writeAt(join(cwd, "AGENTS.md"), "# rules\n");
    writeAt(join(cwd, "tooling/lint/rule.mjs"), "export default {};\n");
    writeAt(join(cwd, "README.md"), "# readme\n");
    runGit(cwd, ["add", "-A"]);
    runGit(cwd, ["commit", "-m", "initial"]);

    const base = runGit(cwd, ["rev-parse", "HEAD"]);

    fn(cwd, base);
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
};

const runPolicyCli = (cwd: string, args: readonly string[]) =>
  spawnSync("bun", [SCRIPT, ...args], { cwd, encoding: "utf8" });

describe("保護対象ファイルの判定", () => {
  test("AGENTS.md・CLAUDE.md・lint・commitlint・structure・git-hooks・ci・workflows・packages/ui を検出すること", () => {
    const paths = [
      "AGENTS.md",
      "CLAUDE.md",
      "apps/admin/AGENTS.md",
      "apps/server/CLAUDE.md",
      "oxlint.config.ts",
      "oxlint.fixtures.config.ts",
      "commitlint.config.ts",
      "tooling/lint/config/project-rules.ts",
      "tooling/lint/rules/modules/one-procedure-per-file.mjs",
      "tooling/structure/directories.ts",
      "tooling/git-hooks/pre-commit.ts",
      "tooling/ci/protected-policy-paths.ts",
      "tooling/ci/check-pull-request-messages.ts",
      ".github/workflows/check.yml",
      "packages/ui/src/primitives/button.tsx",
      "packages/ui/src/primitives/actions/dashed-button.tsx",
      "packages/ui/src/theme.css",
    ];

    expect(findProtectedPolicyPaths(paths)).toEqual(paths.toSorted());
  });

  test("通常のコードや DECISIONS.md・review プロンプトは保護対象に含めないこと", () => {
    const paths = [
      "DECISIONS.md",
      "GLOSSARY.md",
      "README.md",
      "packages/contract/src/index.ts",
      "apps/server/src/features/articles/reading/list-articles.ts",
      "apps/admin/src/routes/home-page.tsx",
      "tooling/review/prompts/architecture.md",
      ".github/pull_request_template.md",
    ];

    expect(findProtectedPolicyPaths(paths)).toEqual([]);
  });
});

describe("保護対象ファイル検出 CLI", () => {
  test("保護対象ファイルの通常変更・リネーム移動・新規追加を検出すること", () => {
    withTempRepo((cwd, base) => {
      writeAt(join(cwd, "AGENTS.md"), "# updated\n");
      writeAt(
        join(cwd, "packages/ui/src/primitives/new-button.tsx"),
        "export const NewButton = () => null;\n",
      );
      mkdirSync(join(cwd, "notes"), { recursive: true });
      runGit(cwd, ["mv", "tooling/lint/rule.mjs", "notes/moved-rule.mjs"]);
      runGit(cwd, ["add", "-A"]);
      runGit(cwd, ["commit", "-m", "edit, add and move"]);

      const head = runGit(cwd, ["rev-parse", "HEAD"]);
      const result = runPolicyCli(cwd, ["--base", base, "--head", head]);

      expect(result.status).toBe(0);
      expect(result.stdout.trim().split("\n")).toEqual([
        "AGENTS.md",
        "packages/ui/src/primitives/new-button.tsx",
        "tooling/lint/rule.mjs",
      ]);
    });
  });

  test("保護対象ファイルを削除しただけでも検出すること", () => {
    withTempRepo((cwd, base) => {
      runGit(cwd, ["rm", "AGENTS.md"]);
      runGit(cwd, ["commit", "-m", "remove agents"]);

      const head = runGit(cwd, ["rev-parse", "HEAD"]);
      const result = runPolicyCli(cwd, ["--base", base, "--head", head]);

      expect(result.status).toBe(0);
      expect(result.stdout.trim()).toBe("AGENTS.md");
    });
  });

  test("保護対象外のファイルだけを変えたときは空で終えること", () => {
    withTempRepo((cwd, base) => {
      writeAt(join(cwd, "README.md"), "# updated\n");
      runGit(cwd, ["add", "-A"]);
      runGit(cwd, ["commit", "-m", "update readme"]);

      const head = runGit(cwd, ["rev-parse", "HEAD"]);
      const result = runPolicyCli(cwd, ["--base", base, "--head", head]);

      expect(result.status).toBe(0);
      expect(result.stdout).toBe("");
    });
  });

  test("引数が足りないときは終了コード 2 で失敗すること", () => {
    const result = runPolicyCli(process.cwd(), ["--base", "HEAD"]);

    expect(result.status).toBe(2);
  });
});
