import { spawnSync } from "node:child_process";

import type { ReviewArguments } from "./arguments";
import type { PreviousRound } from "./records/previous";

/** 固定したレビュー対象のコミットの SHA、レビューするブランチの名前、結果のフォルダに使うブランチの名前。 */
type PinnedHead = {
  /** レビューするコミットの SHA。 */
  readonly head: string;
  /** レビューするブランチの名前。 */
  readonly headBranch: string | undefined;
  /** 結果のフォルダに使うブランチの名前。 */
  readonly resultsBranch: string;
};

/** 比較元とレビュー対象のコミットの SHA で固定した範囲。 */
export type PinnedRange = PinnedHead & {
  /** 比較元のコミットの SHA。 */
  readonly base: string;
};

/** 読み取り専用で解決した差分の範囲。 */
export type ResolvedDiffRange = {
  /** 比較元のコミットの SHA。 */
  readonly base: string;
  /** 対象のコミットの SHA。 */
  readonly head: string;
  /** 2つのコミットの間に差分があるか。 */
  readonly hasDiff: boolean;
};

const git = (cwd: string, ...args: string[]) =>
  spawnSync("git", args, { cwd, encoding: "utf8" });

const readGit = (cwd: string, ...args: string[]): string | undefined => {
  const result = git(cwd, ...args);

  return result.status === 0 ? result.stdout.trim() : undefined;
};

const currentBranch = (cwd: string): string | undefined =>
  readGit(cwd, "branch", "--show-current") || undefined;

const resolveRevision = (cwd: string, revision: string): string | undefined =>
  readGit(
    cwd,
    "rev-parse",
    "--verify",
    "--quiet",
    "--end-of-options",
    revision,
  );

/** git がコミットに解決できる指定を、コミットの SHA にする。 */
export const resolveCommit = (
  cwd: string,
  revision: string,
): string | undefined => {
  if (!revision.startsWith(":/")) {
    return resolveRevision(cwd, `${revision}^{commit}`);
  }

  const sha = resolveRevision(cwd, revision);

  return sha === undefined
    ? undefined
    : resolveRevision(cwd, `${sha}^{commit}`);
};

const branchCommit = (cwd: string, ref: string): string | undefined =>
  readGit(cwd, "show-ref", "--verify", "--hash", "--", ref);

const isBehindOrigin = (cwd: string, base: string): boolean => {
  const local = branchCommit(cwd, `refs/heads/${base}`);
  const remote = branchCommit(cwd, `refs/remotes/origin/${base}`);

  return (
    local !== undefined &&
    remote !== undefined &&
    local !== remote &&
    git(cwd, "merge-base", "--is-ancestor", local, remote).status === 0
  );
};

const pinHead = (
  cwd: string,
  head: string | undefined,
): PinnedHead | string => {
  const branch = head ?? currentBranch(cwd);

  if (branch === undefined) {
    return "今のブランチがありません(detached HEAD)。--head に手元のブランチを渡してください。";
  }

  const headCommit = branchCommit(cwd, `refs/heads/${branch}`);

  if (headCommit !== undefined) {
    return { head: headCommit, headBranch: branch, resultsBranch: branch };
  }

  if (head === undefined) {
    return `今のブランチ ${branch} にコミットがありません。`;
  }

  const commit = resolveCommit(cwd, head);

  if (commit === undefined) {
    return `手元にブランチ ${head} が無く、${head} をコミットに解決できませんでした。`;
  }

  const resultsBranch = currentBranch(cwd);

  return resultsBranch === undefined
    ? "今のブランチがありません(detached HEAD)。コミットを指定したときは、結果のフォルダの名前に今のブランチの名前を使うので、ブランチを checkout するか、--head に手元のブランチを渡してください。"
    : { head: commit, headBranch: undefined, resultsBranch };
};

/** レビューの要否判定など読み取り専用用途で、base と head のコミット範囲を解決する。 */
export const resolveDiffRange = (
  cwd: string,
  { base, head }: Pick<ReviewArguments, "base" | "head">,
): ResolvedDiffRange | string => {
  const target = head ?? currentBranch(cwd);

  if (target === undefined) {
    return "今のブランチがありません(detached HEAD)。--head にブランチかコミットを渡してください。";
  }

  const headCommit =
    branchCommit(cwd, `refs/heads/${target}`) ?? resolveCommit(cwd, target);

  if (headCommit === undefined) {
    return `${target} をコミットに解決できませんでした。`;
  }

  const baseCommit = resolveCommit(cwd, base);

  if (baseCommit === undefined) {
    return `${base} がありません。`;
  }

  if (isBehindOrigin(cwd, base)) {
    return `手元の ${base} は、origin/${base} より古いので、git fetch してから、--base に origin/${base} を渡してください。`;
  }

  const hasDiff =
    git(cwd, "diff", "--quiet", `${baseCommit}...${headCommit}`).status !== 0;

  return { base: baseCommit, head: headCommit, hasDiff };
};

/** レビューする範囲と、結果のフォルダに使うブランチを決める。 */
export const pinRange = (
  cwd: string,
  { base, head }: Pick<ReviewArguments, "base" | "head">,
): PinnedRange | string => {
  const pinnedHead = pinHead(cwd, head);

  if (typeof pinnedHead === "string") {
    return pinnedHead;
  }

  const baseCommit = resolveCommit(cwd, base);

  if (baseCommit === undefined) {
    return `${base} がありません。`;
  }

  if (isBehindOrigin(cwd, base)) {
    return `手元の ${base} は、origin/${base} より古いので、git fetch してから、--base に origin/${base} を渡してください。`;
  }

  return git(cwd, "diff", "--quiet", `${baseCommit}...${pinnedHead.head}`)
    .status === 0
    ? `${base} と ${pinnedHead.headBranch ?? pinnedHead.head} のあいだに差分がありません。`
    : { base: baseCommit, ...pinnedHead };
};

/** 直したコミットの範囲。 */
type FixRange = {
  /** 前回のコミットと判定。 */
  readonly previous: Pick<PreviousRound, "head" | "hasVerdict">;
  /** 今回レビューするコミットの SHA。 */
  readonly head: string;
};

/** 前回のコミットから今のコミットまでを、直したコミットとして読めるかを確かめる。 */
export const checkFixRange = (
  cwd: string,
  { head, previous }: FixRange,
): string | undefined => {
  if (!previous.hasVerdict) {
    return "前回の判定を読めなかったので、--full を付けて、ブランチの変更全体をレビューしてください。";
  }

  return git(cwd, "merge-base", "--is-ancestor", previous.head, head).status ===
    0
    ? undefined
    : `前回レビューしたコミット ${previous.head} が、今の head の祖先にありません(rebase したときなど)。直したコミットを決められないので、--full を付けて、ブランチの変更全体をレビューしてください。`;
};
