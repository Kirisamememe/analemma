import type { AgyReviewer, ClaudeReviewer, Reviewer } from "./perspectives";

/** 外部の CLI に渡す場所。 */
export type ReviewPaths = {
  /** レビューするコミットの中身を書き出したフォルダ。 */
  readonly tree: string;
  /** 差分とコミットのメッセージを書き出したフォルダ。 */
  readonly context: string;
  /** 結果を書くファイル。 */
  readonly result: string;
};

/** コマンドを組み立てる材料。 */
type CommandRequest = {
  /** レビューに使う CLI とモデル。 */
  readonly reviewer: Reviewer;
  /** 外部の CLI に渡す場所。 */
  readonly paths: ReviewPaths;
};

/** 外部の CLI を、読み取り専用で呼ぶコマンド。 */
export type ReviewCommand = {
  /** 実行するファイル。 */
  readonly command: string;
  /** 引数。 */
  readonly args: readonly string[];
  /** 結果を、CLI がファイルに書くか、標準出力に出すか。 */
  readonly output: "file" | "stdout";
  /** CLI を流すフォルダ(引数で渡せない CLI だけ)。 */
  readonly cwd?: string;
  /** prompt を標準入力でなく引数で渡す CLI の、prompt の前に付ける文字列。 */
  readonly promptFlag?: string;
};

const buildAgyCommand = (
  { model }: AgyReviewer,
  paths: ReviewPaths,
): ReviewCommand => ({
  command: "agy",
  args: [
    "--sandbox",
    "--add-dir",
    paths.context,
    "--model",
    model,
    "--output-format",
    "text",
  ],
  output: "stdout",
  cwd: paths.tree,
  promptFlag: "--print=",
});

const buildClaudeCommand = (
  { effort, model }: ClaudeReviewer,
  paths: ReviewPaths,
): ReviewCommand => ({
  command: "claude",
  args: [
    "-p",
    "--model",
    model,
    "--effort",
    effort,
    "--permission-mode",
    "dontAsk",
    "--tools",
    "Read,Glob,Grep",
    "--setting-sources",
    "user",
    "--settings",
    '{"disableAllHooks":true}',
    "--add-dir",
    paths.context,
    "--output-format",
    "text",
  ],
  output: "stdout",
  cwd: paths.tree,
});

/** 観点に割り当てたモデルを、読み取り専用で呼ぶコマンドを組み立てる。 */
export const buildReviewCommand = ({
  paths,
  reviewer,
}: CommandRequest): ReviewCommand => {
  switch (reviewer.runner) {
    case "agy": {
      return buildAgyCommand(reviewer, paths);
    }
    case "claude": {
      return buildClaudeCommand(reviewer, paths);
    }
    case "codex": {
      return {
        command: "codex",
        args: [
          "exec",
          "-m",
          reviewer.model,
          "-c",
          `model_reasoning_effort="${reviewer.effort}"`,
          "-s",
          "read-only",
          "--skip-git-repo-check",
          "-C",
          paths.tree,
          "-o",
          paths.result,
          "-",
        ],
        output: "file",
      };
    }
  }
};
