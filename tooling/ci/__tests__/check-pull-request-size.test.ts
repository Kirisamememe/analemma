import { afterAll, describe, expect, setDefaultTimeout, test } from "bun:test";
import { spawnSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

import {
  checkPullRequest,
  git,
  makePullRequest,
  removeTemporaryRepositories,
} from "../pull-request-fixture";

setDefaultTimeout(30_000);

afterAll(removeTemporaryRepositories);

/** 一時リポジトリに作る、ファイルを置いたコミット。 */
type Snapshot = {
  /** 一時リポジトリの直下。 */
  readonly root: string;
  /** 親のコミットの SHA。 */
  readonly parents: readonly string[];
  /** 置くファイルの名前と行数。 */
  readonly files: Readonly<Record<string, number>>;
  /** コミットの日時(Unix 時間の秒)。 */
  readonly committedAt?: number;
};

const commitFiles = ({
  committedAt = Math.floor(Date.now() / 1000),
  files,
  parents,
  root,
}: Snapshot): string => {
  git(root, "read-tree", "--empty");

  for (const [name, lines] of Object.entries(files)) {
    mkdirSync(dirname(join(root, name)), { recursive: true });
    writeFileSync(join(root, name), "追加\n".repeat(lines));
    git(root, "add", name);
  }

  const signature = `test <test@example.invalid> ${committedAt} +0000`;

  const commit = [
    `tree ${git(root, "write-tree")}`,
    ...parents.map((parent) => `parent ${parent}`),
    `author ${signature}`,
    `committer ${signature}`,
    "",
    "docs: 説明を足す",
    "",
  ].join("\n");

  return spawnSync("git", ["hash-object", "-w", "-t", "commit", "--stdin"], {
    cwd: root,
    input: commit,
    encoding: "utf8",
  }).stdout.trim();
};

/** main が hotfix で先に進んだ一時リポジトリ。 */
type PhaseWithHotfix = {
  /** 一時リポジトリの直下。 */
  readonly root: string;
  /** フェーズのブランチの先端の SHA。 */
  readonly base: string;
  /** main の先端の SHA。 */
  readonly hotfix: string;
};

const makePhaseWithHotfix = (name: string): PhaseWithHotfix => {
  const { root, base: branchPoint } = makePullRequest(name, {
    base: [],
    pullRequest: [],
  });

  const base = commitFiles({
    root,
    parents: [branchPoint],
    files: { "phase.txt": 3 },
    committedAt: 1_000_000_000,
  });

  const hotfix = commitFiles({
    root,
    parents: [branchPoint],
    files: { "hotfix.txt": 900 },
    committedAt: 1_000_000_001,
  });

  git(root, "update-ref", "refs/remotes/origin/main", hotfix);

  return { root, base, hotfix };
};

describe("PR の追加行数", () => {
  test("main を取り込む PR では、main から取り込んだ分を数えないこと", async () => {
    const { root, base, hotfix } = makePhaseWithHotfix("size-main-sync");

    const head = commitFiles({
      root,
      parents: [base, hotfix],
      files: { "phase.txt": 3, "hotfix.txt": 900, "resolution.txt": 10 },
    });

    const result = await checkPullRequest({
      pullRequest: { root, base, commits: [head] },
      title: "chore: main を取り込む",
    });

    expect(result.stdout).toContain("main から取り込んだ分は数えません。");
    expect(result.stdout).toContain("追加 10 行");
    expect(result.status).toBe(0);
  });

  test("main を取り込んだ後にフェーズのブランチが進んでも、取り込みに足した分だけを数えること", async () => {
    const { root, base, hotfix } = makePhaseWithHotfix("size-main-sync-behind");

    const head = commitFiles({
      root,
      parents: [base, hotfix],
      files: { "phase.txt": 3, "hotfix.txt": 900, "resolution.txt": 10 },
    });

    const advanced = commitFiles({
      root,
      parents: [base],
      files: { "phase.txt": 1 },
    });

    const result = await checkPullRequest({
      pullRequest: { root, base: advanced, commits: [head] },
      title: "chore: main を取り込む",
    });

    expect(result.stdout).toContain("追加 10 行");
    expect(result.status).toBe(0);
  });

  test("先に main を取り込んだ PR が入った後も、後の取り込みに足した分だけを数えること", async () => {
    const { root, base, hotfix } = makePhaseWithHotfix("size-main-sync-twice");

    const firstSync = commitFiles({
      root,
      parents: [base, hotfix],
      files: { "phase.txt": 3, "hotfix.txt": 900 },
    });

    const nextHotfix = commitFiles({
      root,
      parents: [hotfix],
      files: { "hotfix.txt": 900, "next-hotfix.txt": 5 },
    });

    git(root, "update-ref", "refs/remotes/origin/main", nextHotfix);

    const head = commitFiles({
      root,
      parents: [base, nextHotfix],
      files: {
        "phase.txt": 3,
        "hotfix.txt": 900,
        "next-hotfix.txt": 5,
        "resolution.txt": 10,
      },
    });

    const result = await checkPullRequest({
      pullRequest: { root, base: firstSync, commits: [head] },
      title: "chore: main を取り込む",
    });

    expect(result.stdout).toContain("追加 10 行");
    expect(result.status).toBe(0);
  });

  test("main が先に進んでいても、子の PR は自分で足した分だけを数えること", async () => {
    const { root, base } = makePhaseWithHotfix("size-main-ahead");

    const head = commitFiles({
      root,
      parents: [base],
      files: { "phase.txt": 3, "child.txt": 10 },
    });

    const result = await checkPullRequest({
      pullRequest: { root, base, commits: [head] },
      title: "docs: 説明を足す",
    });

    expect(result.stdout).not.toContain("main から取り込んだ分");
    expect(result.stdout).toContain("追加 10 行");
    expect(result.status).toBe(0);
  });

  test.each([
    { head: "phase/3", base: "main", status: 0 },
    { head: "phase/3", base: "staging1", status: 0 },
    { head: "phase/3", base: "develop", status: 0 },
    { head: "hotfix/20261129", base: "main", status: 0 },
    { head: "claude/child", base: "staging1", status: 1 },
    { head: "claude/child", base: "develop", status: 1 },
  ])(
    "$head を $base に入れる上限を超える PR は、終了コード $status を返すこと",
    async ({ head, base, status }) => {
      const { root, base: branchPoint } = makePullRequest(
        `size-${head.replace("/", "-")}-into-${base}`,
        { base: [], pullRequest: [] },
      );

      const tip = commitFiles({
        root,
        parents: [branchPoint],
        files: { "changes.txt": 801 },
      });

      git(root, "update-ref", `refs/heads/${base}`, branchPoint);
      git(root, "update-ref", `refs/heads/${head}`, tip);

      const result = await checkPullRequest({
        pullRequest: { root, base, commits: [head] },
        title: "feat: 変更を入れる",
      });

      expect(result.stdout.includes("行数制限の対象外です")).toBe(status === 0);
      expect(result.status).toBe(status);
    },
  );

  test.each([
    { repository: "owner/analemma", head: "phase/3", base: "main", status: 0 },
    {
      repository: "owner/analemma",
      head: "phase/3",
      base: "staging1",
      status: 0,
    },
    {
      repository: "owner/analemma",
      head: "phase/3",
      base: "develop",
      status: 0,
    },
    {
      repository: "owner/analemma",
      head: "hotfix/20261129",
      base: "main",
      status: 0,
    },
    {
      repository: "owner/analemma",
      head: "claude/child",
      base: "main",
      status: 1,
    },
    {
      repository: "fork/analemma",
      head: "phase/3",
      base: "staging1",
      status: 1,
    },
  ])(
    "CI では、$repository の $head を $base に入れる上限を超える PR に、終了コード $status を返すこと",
    async ({ repository, head, base, status }) => {
      const { root, base: branchPoint } = makePullRequest(
        `size-ci-${repository}-${head}-into-${base}`.replaceAll("/", "-"),
        { base: [], pullRequest: [] },
      );

      const tip = commitFiles({
        root,
        parents: [branchPoint],
        files: { "changes.txt": 801 },
      });

      const result = await checkPullRequest({
        pullRequest: { root, base: branchPoint, commits: [tip] },
        title: "feat: 変更を入れる",
        env: {
          GITHUB_ACTIONS: "true",
          PR_HEAD_REPO: repository,
          GITHUB_REPOSITORY: "owner/analemma",
          GITHUB_BASE_REF: base,
          GITHUB_HEAD_REF: head,
        },
      });

      expect(result.stdout.includes("行数制限の対象外です")).toBe(status === 0);
      expect(result.status).toBe(status);
    },
  );

  test.each([
    { path: "apps/server/src/images/__tests__/upload.test.ts", added: 10 },
    { path: "apps/storybook/src/ui/primitives/button.stories.tsx", added: 10 },
    { path: "apps/storybook/src/ui/primitives/badge.stories.ts", added: 10 },
    { path: "apps/server/DECISIONS.md", added: 10 },
    { path: "tooling/lint/fixtures/invalid/files/long.ts", added: 10 },
    { path: "bun.lock", added: 10 },
    { path: "apps/server/src/db/migrations/0001_images.sql", added: 10 },
    { path: "packages/markdown-theme/theme.css", added: 10 },
    { path: "packages/markdown-html/style.css", added: 10 },
    { path: "packages/ui/src/app.css", added: 610 },
    { path: "apps/admin/src/testing/render.tsx", added: 610 },
  ])(
    "$path に600行、製品のコードに10行を足した PR の追加を、$added 行と数えること",
    async ({ path, added }) => {
      const { root, base } = makePullRequest(
        `size-path-${path.replaceAll("/", "-")}`,
        { base: [], pullRequest: [] },
      );

      const head = commitFiles({
        root,
        parents: [base],
        files: { [path]: 600, "apps/server/src/images/upload.ts": 10 },
      });

      const result = await checkPullRequest({
        pullRequest: { root, base, commits: [head] },
        title: "feat: 画像を送る",
        env: { GITHUB_ACTIONS: "true" },
      });

      expect(result.stdout).toContain(`追加 ${String(added)} 行`);
      expect(result.status).toBe(0);
    },
  );

  test.each([
    { lines: 500, where: "手元", status: 0, notice: false },
    { lines: 501, where: "手元", status: 1, notice: false },
    { lines: 500, where: "CI", status: 0, notice: false },
    { lines: 501, where: "CI", status: 0, notice: true },
    { lines: 800, where: "CI", status: 0, notice: true },
    { lines: 801, where: "CI", status: 1, notice: false },
  ])(
    "$where では、追加 $lines 行なら終了コード $status を返すこと",
    async ({ lines, where, status, notice }) => {
      const { root, base } = makePullRequest(`size-${where}-${String(lines)}`, {
        base: [],
        pullRequest: [],
      });

      const head = commitFiles({
        root,
        parents: [base],
        files: { "changes.txt": lines },
      });

      const result = await checkPullRequest({
        pullRequest: { root, base, commits: [head] },
        title: "docs: 説明を足す",
        env: where === "CI" ? { GITHUB_ACTIONS: "true" } : {},
      });

      expect(result.stdout).toContain(`追加 ${String(lines)} 行`);
      expect(result.stdout.includes("上限の500行を超えています")).toBe(notice);
      expect(result.status).toBe(status);
    },
  );
});
