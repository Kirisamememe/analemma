import { parseArgs } from "node:util";

import { PERSPECTIVES, type Perspective, type Reviewer } from "./perspectives";

/** 読み取れた引数。 */
export type ReviewArguments = {
  /** どの結果か。 */
  readonly _tag: "Parsed";
  /** レビューの観点。 */
  readonly perspective: Perspective;
  /** レビューを流すものとモデル。 */
  readonly reviewer: Reviewer;
  /** 比べる元のブランチ。 */
  readonly base: string;
  /** レビューするブランチの名前かコミットの指定。 */
  readonly head: string | undefined;
  /** 2回目から、ブランチの変更の全体をレビューするか。 */
  readonly full: boolean;
};

/** 引数を読めなかったこと。 */
export type InvalidArguments = {
  /** どの結果か。 */
  readonly _tag: "Invalid";
  /** 読めなかった理由。 */
  readonly problem: string;
};

/** `parseArgs` が読んだ option の値。 */
type OptionValues = {
  /** `--perspective` の値。 */
  readonly perspective?: string | undefined;
  /** `--reviewer` の値。 */
  readonly reviewer?: string | undefined;
  /** `--base` の値。 */
  readonly base?: string | undefined;
  /** `--head` の値。 */
  readonly head?: string | undefined;
  /** `--full` の値。 */
  readonly full?: boolean | undefined;
};

const readOptions = (argv: readonly string[]): OptionValues | string => {
  try {
    return parseArgs({
      args: [...argv],
      options: {
        perspective: { type: "string" },
        reviewer: { type: "string" },
        base: { type: "string" },
        head: { type: "string" },
        full: { type: "boolean" },
      },
      strict: true,
      allowPositionals: false,
    }).values;
  } catch (error) {
    return error instanceof Error ? error.message : String(error);
  }
};

const PERSPECTIVE_IDS = PERSPECTIVES.map(({ id }) => id).join("・");

const resolveReviewer = (
  perspective: Perspective,
  requested: string | undefined,
): Reviewer | string => {
  if (perspective.reviewers !== undefined) {
    const names = Object.keys(perspective.reviewers);

    if (requested === undefined || requested === "") {
      return `「${perspective.label}」の観点では、--reviewer に ${names.join("・")} のどれかを渡してください。`;
    }

    const matched = perspective.reviewers[requested];

    if (matched === undefined) {
      return `--reviewer には、${names.join("・")} のどれかを渡してください。`;
    }

    return matched;
  }

  if (requested !== undefined) {
    return `「${perspective.label}」の観点はモデルが固定のため、--reviewer は指定できません。`;
  }

  if (perspective.reviewer === undefined) {
    return `「${perspective.label}」の観点にレビュー担当が設定されていません。`;
  }

  return perspective.reviewer;
};

/** `bun run review` の引数を読む。 */
export const parseReviewArguments = (
  argv: readonly string[],
): ReviewArguments | InvalidArguments => {
  const options = readOptions(argv);

  if (typeof options === "string") {
    return { _tag: "Invalid", problem: options };
  }

  const perspective = PERSPECTIVES.find(({ id }) => id === options.perspective);

  if (perspective === undefined) {
    return {
      _tag: "Invalid",
      problem: `--perspective には、${PERSPECTIVE_IDS} のどれかを渡してください。`,
    };
  }

  const reviewer = resolveReviewer(perspective, options.reviewer);

  if (typeof reviewer === "string") {
    return { _tag: "Invalid", problem: reviewer };
  }

  if (options.base === undefined || options.base === "") {
    return {
      _tag: "Invalid",
      problem: "--base に、比べる元のブランチを渡してください。",
    };
  }

  return {
    _tag: "Parsed",
    perspective,
    reviewer,
    base: options.base,
    head: options.head === "" ? undefined : options.head,
    full: options.full === true,
  };
};
