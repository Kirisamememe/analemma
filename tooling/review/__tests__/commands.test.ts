import { describe, expect, test } from "bun:test";

import { buildReviewCommand } from "../commands";

const PATHS = {
  tree: "/tmp/review/tree",
  context: "/tmp/review/context",
  result: "/repo/.private/reviews/claude/x/logic-1.md",
};

describe("レビューのコマンドを組み立てること", () => {
  test("Codex は、読み取り専用の sandbox で、prompt を標準入力から読み、結果をファイルに書くこと", () => {
    expect(
      buildReviewCommand({
        reviewer: { runner: "codex", model: "gpt-6.2-sol", effort: "xhigh" },
        paths: PATHS,
      }),
    ).toEqual({
      command: "codex",
      args: [
        "exec",
        "-m",
        "gpt-6.2-sol",
        "-c",
        'model_reasoning_effort="xhigh"',
        "-s",
        "read-only",
        "--skip-git-repo-check",
        "-C",
        PATHS.tree,
        "-o",
        PATHS.result,
        "-",
      ],
      output: "file",
    });
  });

  test("Antigravity は、書き込みを承認しない既定のモードと sandbox で、コミットの中身のフォルダから流し、prompt を引数で渡して、結果を標準出力に出すこと", () => {
    expect(
      buildReviewCommand({
        reviewer: { runner: "agy", model: "gemini-4-hydrogen-high" },
        paths: PATHS,
      }),
    ).toEqual({
      command: "agy",
      args: [
        "--sandbox",
        "--add-dir",
        PATHS.context,
        "--model",
        "gemini-4-hydrogen-high",
        "--output-format",
        "text",
      ],
      output: "stdout",
      cwd: PATHS.tree,
      promptFlag: "--print=",
    });
  });

  test("Claude Code は、読み取り専用のツールだけを有効にして作業フォルダの hook を無効にし、prompt を標準入力から読んで結果を標準出力に出すこと", () => {
    expect(
      buildReviewCommand({
        reviewer: { runner: "claude", model: "opus", effort: "high" },
        paths: PATHS,
      }),
    ).toEqual({
      command: "claude",
      args: [
        "-p",
        "--model",
        "opus",
        "--effort",
        "high",
        "--permission-mode",
        "dontAsk",
        "--tools",
        "Read,Glob,Grep",
        "--setting-sources",
        "user",
        "--settings",
        '{"disableAllHooks":true}',
        "--add-dir",
        PATHS.context,
        "--output-format",
        "text",
      ],
      output: "stdout",
      cwd: PATHS.tree,
    });
  });
});
