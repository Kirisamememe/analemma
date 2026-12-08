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
  /** レビュー回数の上限を上書きする値。 */
  readonly maxRounds: number | undefined;
  /** Stacked PR 全体のまとめレビューとして扱うか。 */
  readonly stack: boolean;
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
  /** `--max-rounds` の値。 */
  readonly "max-rounds"?: string | undefined;
  /** `--stack` の値。 */
  readonly stack?: boolean | undefined;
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
        "max-rounds": { type: "string" },
        stack: { type: "boolean" },
      },
      strict: true,
      allowPositionals: false,
    }).values;
  } catch (error) {
    return error instanceof Error ? error.message : String(error);
  }
};

const POSITIVE_INTEGER = /^[1-9]\d*$/v;

const resolveMaxRounds = (
  perspective: Perspective,
  requested: string | undefined,
): number | undefined | string => {
  if (requested === undefined) {
    return undefined;
  }

  if (!POSITIVE_INTEGER.test(requested)) {
    return `--max-rounds には 1〜${String(perspective.maxRounds)} の整数を渡してください。`;
  }

  const parsed = Number(requested);

  if (parsed > perspective.maxRounds) {
    return `--max-rounds は観点「${perspective.label}」の上限(${String(perspective.maxRounds)} 回)以下にしてください。`;
  }

  return parsed;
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

  const maxRounds = resolveMaxRounds(perspective, options["max-rounds"]);

  if (typeof maxRounds === "string") {
    return { _tag: "Invalid", problem: maxRounds };
  }

  const stack = options.stack === true;

  if (stack && perspective.id !== "architecture") {
    return {
      _tag: "Invalid",
      problem: "--stack は architecture 観点でのみ指定できます。",
    };
  }

  return {
    _tag: "Parsed",
    perspective,
    reviewer,
    base: options.base,
    head: options.head === "" ? undefined : options.head,
    full: options.full === true,
    maxRounds,
    stack,
  };
};
