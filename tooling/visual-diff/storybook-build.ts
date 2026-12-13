import { spawnSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  renameSync,
  rmSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { findMainCheckout } from "../structure/private-name-list";

/** Storybook の index.json から取り出した story の情報。 */
export type StoryEntry = {
  /** story の ID。 */
  readonly id: string;
  /** story のタイトル。 */
  readonly title: string;
  /** story の名前。 */
  readonly name: string;
};

/** Storybook ビルドの結果。 */
export type StorybookBuild = {
  /** ビルド対象のラベル。 */
  readonly label: string;
  /** 静的ビルドの出力フォルダ。 */
  readonly dir: string;
  /** 一時フォルダを片付ける関数。 */
  readonly cleanup: () => void;
};

/** ref のビルド入力。 */
export type BuildRefInput = {
  /** リポジトリのルート。 */
  readonly repoRoot: string;
  /** git の ref またはコミット。 */
  readonly ref: string;
  /** キャッシュを使わずに作り直すか。 */
  readonly noCache: boolean;
};

const run = (cwd: string, argv: readonly string[]): string => {
  const [command = "", ...args] = argv;

  const result = spawnSync(command, args, {
    cwd,
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
  });

  if (result.status !== 0) {
    throw new Error(
      `${argv.join(" ")} が失敗した:\n${result.stdout}${result.stderr}`,
    );
  }

  return result.stdout.trim();
};

const buildInto = (cwd: string, outputDir: string): void => {
  const storybookDir = join(cwd, "apps", "storybook");

  run(storybookDir, [
    join(storybookDir, "node_modules", ".bin", "storybook"),
    "build",
    "--quiet",
    "-o",
    outputDir,
  ]);
};

/** git の ref に対する Storybook 静的ビルドを用意する。 */
export const buildStorybookForRef = ({
  repoRoot,
  ref,
  noCache,
}: BuildRefInput): StorybookBuild => {
  const sha = run(repoRoot, [
    "git",
    "rev-parse",
    "--verify",
    `${ref}^{commit}`,
  ]);

  const buildsDir = join(
    findMainCheckout(repoRoot),
    ".private",
    "visual-diff",
    "builds",
  );

  const cacheDir = join(buildsDir, sha);

  if (!noCache && existsSync(join(cacheDir, "index.json"))) {
    return { label: sha, dir: cacheDir, cleanup: () => undefined };
  }

  mkdirSync(buildsDir, { recursive: true });
  const worktreeDir = mkdtempSync(join(tmpdir(), "analemma-visual-diff-wt-"));
  const tempBuildDir = `${cacheDir}.tmp-${String(process.pid)}`;
  rmSync(tempBuildDir, { recursive: true, force: true });

  try {
    run(repoRoot, ["git", "worktree", "add", "--detach", worktreeDir, sha]);
    run(worktreeDir, [
      "bun",
      "install",
      "--frozen-lockfile",
      "--ignore-scripts",
    ]);
    buildInto(worktreeDir, tempBuildDir);
    rmSync(cacheDir, { recursive: true, force: true });
    renameSync(tempBuildDir, cacheDir);
  } finally {
    rmSync(tempBuildDir, { recursive: true, force: true });
    spawnSync("git", ["worktree", "remove", "--force", worktreeDir], {
      cwd: repoRoot,
    });
    rmSync(worktreeDir, { recursive: true, force: true });
  }

  return { label: sha, dir: cacheDir, cleanup: () => undefined };
};

/** 現在の作業ツリーから Storybook 静的ビルドを作る。 */
export const buildStorybookForWorktree = (repoRoot: string): StorybookBuild => {
  const dir = mkdtempSync(join(tmpdir(), "analemma-visual-diff-head-"));

  try {
    buildInto(repoRoot, dir);
  } catch (error) {
    rmSync(dir, { recursive: true, force: true });
    throw error;
  }

  return {
    label: "working-tree",
    dir,
    cleanup: () => {
      rmSync(dir, { recursive: true, force: true });
    },
  };
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

/** ビルド済みの index.json から story の一覧を読む。 */
export const readStoryIndex = (buildDir: string): StoryEntry[] => {
  const parsed: unknown = JSON.parse(
    readFileSync(join(buildDir, "index.json"), "utf8"),
  );

  const entries = isRecord(parsed) ? parsed["entries"] : undefined;

  if (!isRecord(entries)) {
    throw new Error(`index.json の entries が読めない(${buildDir})。`);
  }

  return Object.values(entries)
    .filter(
      (entry): entry is Record<string, unknown> =>
        isRecord(entry) && entry["type"] === "story",
    )
    .flatMap((entry) => {
      const { id, title, name } = entry;

      return typeof id === "string" &&
        typeof title === "string" &&
        typeof name === "string"
        ? [{ id, title, name }]
        : [];
    })
    .toSorted((left, right) => (left.id < right.id ? -1 : 1));
};
