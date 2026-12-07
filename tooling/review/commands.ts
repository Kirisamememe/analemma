import type {
  AgyReviewer,
  ClaudeReviewer,
  CursorReviewer,
  Reviewer,
} from "./perspectives";

/** Cursor のモデルを選ぶための材料。 */
type CursorModelChoice = {
  /** 使いたいモデルの ID を、先に試す順に並べたもの。 */
  readonly candidates: readonly string[];
  /** `cursor-agent models` の出力。 */
  readonly listing: string;
};

const LINE_BREAK = /\r?\n/v;
const MODEL_LINE = /^(?<id>\S+) - /v;

/** 候補のうち、`cursor-agent models` に載っている最初のモデルを選ぶ。 */
export const chooseCursorModel = ({
  candidates,
  listing,
}: CursorModelChoice): string | undefined => {
  const available = new Set(
    listing
      .split(LINE_BREAK)
      .map((line) => MODEL_LINE.exec(line.trim())?.groups?.["id"])
      .filter((id) => id !== undefined),
  );

  return candidates.find((candidate) => available.has(candidate));
};

/** Cursor の CLI で、選んだモデルで流すレビュー。 */
export type CursorCall = {
  /** レビューを流すもの。 */
  readonly runner: "cursor";
  /** 選んだモデルの ID。 */
  readonly model: string;
};

/** 外の CLI に渡す場所。 */
export type ReviewPaths = {
  /** レビューするコミットの中身を書き出したフォルダ。 */
  readonly tree: string;
  /** 差分とコミットのメッセージを書き出したフォルダ。 */
  readonly context: string;
  /** 結果を書くファイル。 */
  readonly result: string;
};

/** 実行するモデルが決まったレビュー担当。 */
export type ResolvedReviewer = Exclude<Reviewer, CursorReviewer> | CursorCall;

/** コマンドを組み立てる材料。 */
type CommandRequest = {
  /** レビューを流すものとモデル。 */
  readonly reviewer: ResolvedReviewer;
  /** 外の CLI に渡す場所。 */
  readonly paths: ReviewPaths;
};

/** 外の CLI を、読み取り専用で呼ぶコマンド。 */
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
    case "cursor": {
      return {
        command: "cursor-agent",
        args: [
          "-p",
          "--mode",
          "ask",
          "--trust",
          "--workspace",
          paths.tree,
          "--add-dir",
          paths.context,
          "--model",
          reviewer.model,
          "--output-format",
          "text",
        ],
        output: "stdout",
      };
    }
  }
};
