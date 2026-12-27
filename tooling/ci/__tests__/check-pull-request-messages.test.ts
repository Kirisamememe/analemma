import { afterAll, describe, expect, setDefaultTimeout, test } from "bun:test";
import { writeFileSync } from "node:fs";
import { join } from "node:path";

import {
  checkPullRequest,
  git,
  makePullRequest,
  removeTemporaryRepositories,
} from "../pull-request-fixture";

setDefaultTimeout(30_000);

afterAll(removeTemporaryRepositories);

describe("PR のコミットのメッセージ", () => {
  test.concurrent("PR のコミットとタイトルが形に合えば、通すこと", async () => {
    const pullRequest = makePullRequest("passing", {
      base: [],
      pullRequest: ["feat: 件名を書く", "fix(server): 期限を直す\n\n本文"],
    });

    const result = await checkPullRequest({
      pullRequest,
      title: "feat: 件名を書く",
    });

    expect(result.status).toBe(0);
  });

  test.concurrent("base より前のコミットは確かめないこと", async () => {
    const pullRequest = makePullRequest("before-base", {
      base: ["update stuff"],
      pullRequest: ["docs: 説明を書く"],
    });

    const result = await checkPullRequest({
      pullRequest,
      title: "docs: 説明を書く",
    });

    expect(result.status).toBe(0);
  });

  test.concurrent("形の合わないコミットがあれば、その SHA を示して落とすこと", async () => {
    const pullRequest = makePullRequest("format", {
      base: [],
      pullRequest: ["docs: 説明を書く", "update stuff"],
    });

    const result = await checkPullRequest({
      pullRequest,
      title: "docs: 説明を書く",
    });

    expect(result.status).toBe(1);
    expect(result.stdout).toContain("[type-empty]");
    expect(
      pullRequest.commits.filter((sha) => result.stderr.includes(sha)),
    ).toEqual(pullRequest.commits.slice(1));
  });

  test.concurrent("コミットのメッセージからも、commit-msg の hook と同じく、ほかのリポジトリの名前を探すこと", async () => {
    const pullRequest = makePullRequest("message-name", {
      base: [],
      pullRequest: ["docs: hidden-repo から写す"],
    });

    const result = await checkPullRequest({
      pullRequest,
      title: "docs: 説明を書く",
    });

    expect(result.status).toBe(1);
    expect(result.stderr).toContain(":1: 「hidden-repo」");
  });
});

describe("PR のタイトル", () => {
  const pullRequest = makePullRequest("title", {
    base: [],
    pullRequest: ["docs: 説明を書く"],
  });

  test.concurrent("形の合わないタイトルなら落とすこと", async () => {
    const result = await checkPullRequest({
      pullRequest,
      title: "update stuff",
    });

    expect(result.status).toBe(1);
    expect(result.stdout).toContain("[type-empty]");
    expect(result.stderr).toContain("pull-request-title");
  });

  test.concurrent("タイトルからも、commit-msg の hook と同じく、ほかのリポジトリの名前を探すこと", async () => {
    const result = await checkPullRequest({
      pullRequest,
      title: "docs: hidden-repo から写す",
    });

    expect(result.status).toBe(1);
    expect(result.stderr).toContain("pull-request-title:1: 「hidden-repo」");
  });

  test.concurrent("1行目の幅を、main に残る PR の番号まで含めて数えること", async () => {
    const [fits, overflows] = await Promise.all([
      checkPullRequest({ pullRequest, title: `feat: ${"あ".repeat(44)}` }),
      checkPullRequest({ pullRequest, title: `feat: ${"あ".repeat(47)}` }),
    ]);

    expect(fits.status).toBe(0);
    expect(overflows.status).toBe(1);
    expect(overflows.stdout).toContain("[header-max-width]");
  });
});

describe("PR の追加行数", () => {
  test.concurrent("コミットとタイトルが形に合っても、追加行数が上限を超えれば落とすこと", async () => {
    const { root, base } = makePullRequest("size", {
      base: [],
      pullRequest: [],
    });

    writeFileSync(join(root, "changes.txt"), "追加\n".repeat(501));
    git(root, "add", "changes.txt");

    const head = git(
      root,
      "commit-tree",
      git(root, "write-tree"),
      "-p",
      base,
      "-m",
      "docs: 説明を書く",
    );

    const result = await checkPullRequest({
      pullRequest: { root, base, commits: [head] },
      title: "docs: 説明を書く",
    });

    expect(result.stdout).toContain("追加 501 行");
    expect(result.status).toBe(1);
  });
});
