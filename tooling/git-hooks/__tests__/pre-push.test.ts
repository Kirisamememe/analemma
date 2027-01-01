import { afterAll, describe, expect, setDefaultTimeout, test } from "bun:test";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const hooksDirectory = join(import.meta.dirname, "..");
const temporaryRoot = mkdtempSync(join(tmpdir(), "analemma-pre-push-"));

setDefaultTimeout(30_000);

afterAll(() => {
  rmSync(temporaryRoot, { recursive: true, force: true });
});

const git = (cwd: string, ...args: string[]) =>
  spawnSync(
    "git",
    [
      "-c",
      "init.defaultBranch=main",
      "-c",
      "user.name=test",
      "-c",
      "user.email=test@example.invalid",
      "-c",
      `core.hooksPath=${hooksDirectory}`,
      ...args,
    ],
    { cwd, encoding: "utf8", env: { ...Bun.env, GITHUB_ACTIONS: "true" } },
  );

const makeRepository = (name: string): string => {
  const remote = join(temporaryRoot, `${name}.git`);
  const root = join(temporaryRoot, name);

  mkdirSync(root, { recursive: true });
  git(temporaryRoot, "init", "--quiet", "--bare", remote);
  git(root, "init", "--quiet");
  git(root, "remote", "add", "origin", remote);
  git(
    root,
    "commit",
    "--quiet",
    "--no-verify",
    "--allow-empty",
    "--message",
    "chore: 作る",
  );
  git(root, "push", "--quiet", "origin", "main");

  return root;
};

/** 一時リポジトリに作る、製品コードを足したブランチ。 */
type Branch = {
  /** 一時リポジトリの直下。 */
  readonly root: string;
  /** 作るブランチの名前。 */
  readonly name: string;
  /** 切る元のブランチの名前。 */
  readonly from: string;
  /** 足す行数。 */
  readonly lines: number;
};

const addBranch = ({ from, lines, name, root }: Branch): void => {
  git(root, "checkout", "--quiet", "-B", name, from);
  writeFileSync(
    join(root, `${name.replaceAll("/", "-")}.ts`),
    "追加\n".repeat(lines),
  );
  git(root, "add", ".");
  git(root, "commit", "--quiet", "--no-verify", "--message", "feat: 足す");
};

const remoteBranches = (root: string): readonly string[] =>
  git(root, "ls-remote", "--heads", "origin")
    .stdout.split("\n")
    .filter((line) => line !== "")
    .map((line) => line.replace(/^.*refs\/heads\//v, ""))
    .toSorted();

describe("初めての push のときの追加行数", () => {
  test.each([
    { lines: 500, status: 0, branches: ["child", "main"] },
    { lines: 501, status: 1, branches: ["main"] },
  ])(
    "初めて push するブランチの追加が $lines 行なら、終了コード $status で終えること",
    ({ lines, status, branches }) => {
      const root = makeRepository(`first-${String(lines)}`);

      addBranch({ root, name: "child", from: "main", lines });

      const result = git(root, "push", "origin", "child");

      expect(result.status).toBe(status);
      expect(result.stdout).toContain(`追加 ${String(lines)} 行`);
      expect(remoteBranches(root)).toEqual(branches);
    },
  );

  test("リモートにもうあるブランチへの push は、確かめないこと", () => {
    const root = makeRepository("second-push");

    addBranch({ root, name: "child", from: "main", lines: 10 });
    git(root, "push", "origin", "child");
    addBranch({ root, name: "grown", from: "child", lines: 600 });

    const result = git(root, "push", "origin", "grown:child");

    expect(result.status).toBe(0);
    expect(result.stdout).not.toContain("追加行数を確かめます");
  });

  test("下のブランチを先に push してあれば、上のブランチは自分で足した分だけを数えること", () => {
    const root = makeRepository("stack-in-order");

    addBranch({ root, name: "lower", from: "main", lines: 400 });
    git(root, "push", "origin", "lower");
    addBranch({ root, name: "upper", from: "lower", lines: 400 });

    const result = git(root, "push", "origin", "upper");

    expect(result.status).toBe(0);
    expect(result.stdout).toContain("origin/lower からの追加行数");
    expect(result.stdout).toContain("追加 400 行");
  });

  test.each([
    { lower: 400, upper: 400, status: 0, branches: ["lower", "main", "upper"] },
    { lower: 501, upper: 10, status: 1, branches: ["main"] },
    { lower: 10, upper: 501, status: 1, branches: ["main"] },
  ])(
    "下に $lower 行、上に $upper 行を足した stack を1回で push したら、終了コード $status で終えること",
    ({ lower, upper, status, branches }) => {
      const root = makeRepository(`stack-${String(lower)}-${String(upper)}`);

      addBranch({ root, name: "lower", from: "main", lines: lower });
      addBranch({ root, name: "upper", from: "lower", lines: upper });

      const result = git(root, "push", "--atomic", "origin", "lower", "upper");

      expect(result.status).toBe(status);
      expect(remoteBranches(root)).toEqual(branches);
    },
  );

  test("フェーズのブランチに main を取り込むブランチは、main が何コミット進んでいても、取り込みに足した分だけを数えること", () => {
    const root = makeRepository("main-sync");

    git(root, "push", "origin", "main:phase/3");
    addBranch({ root, name: "phase/3", from: "main", lines: 600 });
    git(root, "push", "origin", "phase/3");
    addBranch({ root, name: "hotfix-1", from: "main", lines: 10 });
    addBranch({ root, name: "main", from: "hotfix-1", lines: 10 });
    git(root, "push", "origin", "main");
    git(root, "checkout", "--quiet", "-B", "sync", "phase/3");
    git(root, "merge", "--quiet", "--no-verify", "--no-edit", "main");

    const result = git(root, "push", "origin", "sync");

    expect(result.stdout).toContain("origin/phase/3 からの追加行数");
    expect(result.stdout).toContain("main から取り込んだ分は数えません。");
    expect(result.status).toBe(0);
  });

  test("ブランチを削除する push は、確かめないこと", () => {
    const root = makeRepository("delete");

    addBranch({ root, name: "child", from: "main", lines: 10 });
    git(root, "push", "origin", "child");

    const result = git(root, "push", "origin", "--delete", "child");

    expect(result.status).toBe(0);
    expect(remoteBranches(root)).toEqual(["main"]);
  });
});
