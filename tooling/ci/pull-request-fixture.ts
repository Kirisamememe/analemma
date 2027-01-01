import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const SCRIPT = join(import.meta.dirname, "check-pull-request-messages.ts");
const temporaryRoot = mkdtempSync(join(tmpdir(), "analemma-ci-"));
const PULL_REQUEST_NUMBER = "7";

/** 作った一時リポジトリを、まとめて削除する。 */
export const removeTemporaryRepositories = (): void => {
  rmSync(temporaryRoot, { recursive: true, force: true });
};

/** 一時リポジトリで git を流し、標準出力を返す。 */
export const git = (cwd: string, ...args: string[]): string =>
  spawnSync(
    "git",
    [
      "-c",
      "init.defaultBranch=main",
      "-c",
      "user.name=test",
      "-c",
      "user.email=test@example.invalid",
      ...args,
    ],
    { cwd, encoding: "utf8" },
  ).stdout.trim();

/** 一時リポジトリに積むコミットのメッセージ。 */
type History = {
  /** base までに積むコミット。 */
  readonly base: readonly string[];
  /** PR に積むコミット。 */
  readonly pullRequest: readonly string[];
};

/** 一時リポジトリと、PR の base と各コミットの SHA。 */
export type PullRequest = {
  /** 一時リポジトリの直下。 */
  readonly root: string;
  /** PR の base の SHA。 */
  readonly base: string;
  /** PR のコミットの SHA を、古い順に並べたもの。 */
  readonly commits: readonly string[];
};

/** 一時リポジトリに順に積む、ファイルを変えないコミット。 */
type Chain = {
  /** 一時リポジトリの直下。 */
  readonly root: string;
  /** 最初のコミットの親の SHA。 */
  readonly parent: string;
  /** 積むコミットのメッセージ。 */
  readonly messages: readonly string[];
};

const commitChain = ({ messages, parent, root }: Chain): string[] => {
  const tree = git(root, "write-tree");
  const shas: string[] = [];

  for (const message of messages) {
    shas.push(
      git(
        root,
        "commit-tree",
        tree,
        "-p",
        shas.at(-1) ?? parent,
        "-m",
        message,
      ),
    );
  }

  return shas;
};

/** base までのコミットと、PR のコミットを積んだ一時リポジトリを作る。 */
export const makePullRequest = (
  name: string,
  history: History,
): PullRequest => {
  const root = join(temporaryRoot, name);

  mkdirSync(join(root, ".private"), { recursive: true });
  writeFileSync(
    join(root, ".private", "other-repositories.txt"),
    "hidden-repo",
  );
  git(root, "init", "--quiet");

  const first = git(
    root,
    "commit-tree",
    git(root, "write-tree"),
    "-m",
    "chore: リポジトリを作る",
  );

  const base =
    commitChain({ root, parent: first, messages: history.base }).at(-1) ??
    first;

  return {
    root,
    base,
    commits: commitChain({ root, parent: base, messages: history.pullRequest }),
  };
};

/** PR の検査の入力。 */
type Check = {
  /** 確かめる PR。 */
  readonly pullRequest: PullRequest;
  /** PR のタイトル。 */
  readonly title: string;
  /** スクリプトに足して渡す環境変数。 */
  readonly env?: Readonly<Record<string, string>>;
};

/** スクリプトを流した結果。 */
type Outcome = {
  /** 終了コード。 */
  readonly status: number;
  /** 標準出力に書いたもの。 */
  readonly stdout: string;
  /** 標準エラーに書いたもの。 */
  readonly stderr: string;
};

/** 一時リポジトリの PR に、PR の検査のスクリプトを流す。 */
export const checkPullRequest = async ({
  env = {},
  pullRequest,
  title,
}: Check): Promise<Outcome> => {
  const { base, commits, root } = pullRequest;

  const child = Bun.spawn(
    [
      process.execPath,
      SCRIPT,
      "--base",
      base,
      "--head",
      commits.at(-1) ?? base,
      "--number",
      PULL_REQUEST_NUMBER,
    ],
    {
      cwd: root,
      env: { ...Bun.env, GITHUB_ACTIONS: "", ...env },
      stdin: new Response(title),
      stdout: "pipe",
      stderr: "pipe",
    },
  );

  const [stdout, stderr, status] = await Promise.all([
    new Response(child.stdout).text(),
    new Response(child.stderr).text(),
    child.exited,
  ]);

  return { status, stdout, stderr };
};
