import { spawnSync } from "node:child_process";
import { parseArgs } from "node:util";

const PROTECTED_PATTERNS = [
  /(?:^|\/)(?:AGENTS|CLAUDE)\.md$/v,
  /^(?:oxlint(?:\.[^\/]+)?|commitlint)\.config\.[cm]?[jt]s$/v,
  /^tooling\/(?:lint|structure|git-hooks|ci)\//v,
  /^\.github\/workflows\//v,
  /^packages\/ui\//v,
];

/** 変更されたパスのうち、ユーザーの承認が要る保護対象ファイルだけを返す。 */
export const findProtectedPolicyPaths = (paths: readonly string[]): string[] =>
  paths
    .filter((path) => PROTECTED_PATTERNS.some((pattern) => pattern.test(path)))
    .toSorted();

const runCli = (argv: readonly string[]): number => {
  const { values } = parseArgs({
    args: [...argv],
    options: {
      base: { type: "string" },
      head: { type: "string" },
    },
    strict: true,
    allowPositionals: false,
  });

  if (
    values.base === undefined ||
    values.base === "" ||
    values.head === undefined ||
    values.head === ""
  ) {
    process.stderr.write(
      "使い方:bun tooling/ci/protected-policy-paths.ts --base <SHA> --head <SHA>\n",
    );

    return 2;
  }

  const diff = spawnSync(
    "git",
    [
      "diff",
      "--name-only",
      "--no-renames",
      "-z",
      `${values.base}...${values.head}`,
    ],
    { encoding: "utf8" },
  );

  if (diff.status !== 0) {
    process.stderr.write(`git diff に失敗した:${diff.stderr}\n`);

    return 1;
  }

  const changed = diff.stdout.split("\0").filter((line) => line !== "");

  for (const path of findProtectedPolicyPaths(changed)) {
    process.stdout.write(`${path}\n`);
  }

  return 0;
};

if (import.meta.main) {
  process.exitCode = runCli(process.argv.slice(2));
}
