import { describe, expect, test } from "bun:test";

import { findProtectedPolicyPaths } from "../protected-policy-paths";

describe("保護対象ファイルの判定", () => {
  test("AGENTS.md・CLAUDE.md・lint・structure・git-hooks・workflows を検出すること", () => {
    const paths = [
      "AGENTS.md",
      "CLAUDE.md",
      "apps/admin/AGENTS.md",
      "apps/server/CLAUDE.md",
      "oxlint.config.ts",
      "oxlint.fixtures.config.ts",
      "tooling/lint/config/project-rules.ts",
      "tooling/lint/rules/modules/one-procedure-per-file.mjs",
      "tooling/structure/directories.ts",
      "tooling/git-hooks/pre-commit.ts",
      ".github/workflows/commit-messages.yml",
    ];

    expect(findProtectedPolicyPaths(paths)).toEqual(paths.toSorted());
  });

  test("通常のコードや DECISIONS.md・review プロンプトは保護対象に含めないこと", () => {
    const paths = [
      "DECISIONS.md",
      "GLOSSARY.md",
      "README.md",
      "apps/server/src/features/articles/reading/list-articles.ts",
      "apps/admin/src/routes/home-page.tsx",
      "tooling/review/prompts/architecture.md",
      "tooling/ci/check-pull-request-messages.ts",
      ".github/pull_request_template.md",
    ];

    expect(findProtectedPolicyPaths(paths)).toEqual([]);
  });
});
