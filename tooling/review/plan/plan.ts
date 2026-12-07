import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { parseArgs } from "node:util";

import { resolveDiffRange } from "../range";
import {
  type ArchitectureReviewPlan,
  assessArchitectureReview,
  formatArchitectureReviewPlan,
} from "./assess";
import { parseGitDiff } from "./parse-diff";

const repoRoot = join(import.meta.dirname, "../../..");
const MAX_BUFFER = 64 * 1024 * 1024;

const USAGE =
  "使い方:bun run review:plan -- --base <比べる元のブランチ> [--head <ブランチかコミット>] [--stack]";

/** 判定する git 範囲。 */
type PlanRange = {
  /** 比べる元のコミット SHA。 */
  readonly base: string;
  /** 対象のコミット SHA。 */
  readonly head: string;
  /** Stacked PR 全体のまとめレビューか。 */
  readonly isStack?: boolean | undefined;
};

/** CLI の option 値。 */
type CliOptions = {
  /** `--base` の値。 */
  readonly base?: string | undefined;
  /** `--head` の値。 */
  readonly head?: string | undefined;
  /** `--stack` の値。 */
  readonly stack?: boolean | undefined;
};

const runGit = (cwd: string, args: readonly string[]): string => {
  const result = spawnSync("git", [...args], {
    cwd,
    encoding: "utf8",
    maxBuffer: MAX_BUFFER,
  });

  if (result.status !== 0) {
    throw new Error(`git ${args.join(" ")} が失敗した:${result.stderr}`);
  }

  return result.stdout;
};

/** git diff からアーキテクチャ設計レビューの要否と推奨回数を判定する。 */
export const planArchitectureReview = (
  cwd: string,
  { base, head, isStack = false }: PlanRange,
): ArchitectureReviewPlan => {
  const range = `${base}...${head}`;

  return assessArchitectureReview({
    files: parseGitDiff({
      nameStatusZ: runGit(cwd, [
        "diff",
        "--name-status",
        "--find-renames",
        "-z",
        range,
      ]),
      numstatZ: runGit(cwd, [
        "diff",
        "--numstat",
        "--find-renames",
        "-z",
        range,
      ]),
    }),
    isStack,
  });
};

const readCliOptions = (argv: readonly string[]): CliOptions | string => {
  try {
    return parseArgs({
      args: [...argv],
      options: {
        base: { type: "string" },
        head: { type: "string" },
        stack: { type: "boolean" },
      },
      strict: true,
      allowPositionals: false,
    }).values;
  } catch (error) {
    return error instanceof Error ? error.message : String(error);
  }
};

const runCli = (argv: readonly string[]): number => {
  const values = readCliOptions(argv);

  if (typeof values === "string") {
    process.stderr.write(`${values}\n${USAGE}\n`);

    return 2;
  }

  if (values.base === undefined || values.base === "") {
    process.stderr.write(
      `--base に、比べる元のブランチを渡してください。\n${USAGE}\n`,
    );

    return 2;
  }

  const resolved = resolveDiffRange(repoRoot, {
    base: values.base,
    head: values.head === "" ? undefined : values.head,
  });

  if (typeof resolved === "string") {
    process.stderr.write(`${resolved}\n`);

    return 2;
  }

  const plan = resolved.hasDiff
    ? planArchitectureReview(repoRoot, {
        base: resolved.base,
        head: resolved.head,
        isStack: values.stack === true,
      })
    : assessArchitectureReview({
        files: [],
        isStack: values.stack === true,
      });

  process.stdout.write(`${formatArchitectureReviewPlan(plan)}\n`);

  return 0;
};

if (import.meta.main) {
  process.exitCode = runCli(process.argv.slice(2));
}
