import { posix } from "node:path";

/** フォルダ直下のファイル数の上限。 */
export const DIRECTORY_FILE_LIMIT = 10;

const UNCOUNTED_FILES = new Set([
  "AGENTS.md",
  "CLAUDE.md",
  "DECISIONS.md",
  "README.md",
]);

const STORY_FILE = /\.stories\.tsx?$/v;

const DIRECTORY_NAME = /^(?:[a-z0-9]+(?:-[a-z0-9]+)*|__tests__)$/v;

const BANNED_DIRECTORY_NAMES = new Set([
  "shared",
  "common",
  "utils",
  "misc",
  "others",
]);

/** 生成物を置くので、名前と数を検査しないフォルダ。 */
export const GENERATED_DIRECTORIES = ["apps/server/src/db/migrations"];

/** ファイル数が上限を超えたフォルダとそのファイル数。 */
export type CrowdedDirectory = {
  /** リポジトリの直下から数えたフォルダのパス。 */
  readonly directory: string;
  /** 直下のファイル数。 */
  readonly entries: number;
};

/** フォルダを調べるための入力。 */
export type DirectoryCheckInput = {
  /** リポジトリの直下から数えた、全ファイルのパス。 */
  readonly paths: readonly string[];
  /** フォルダ直下のファイル数の上限。 */
  readonly limit: number;
};

const isGenerated = (directory: string): boolean =>
  GENERATED_DIRECTORIES.some(
    (generated) =>
      directory === generated || directory.startsWith(`${generated}/`),
  );

const isChecked = (directory: string): boolean =>
  directory !== "" &&
  !directory.split("/").some((segment) => segment.startsWith(".")) &&
  !isGenerated(directory);

const collectDirectories = (paths: readonly string[]): Set<string> => {
  const directories = new Set<string>();

  for (const path of paths) {
    let directory = posix.dirname(path);

    while (directory !== "." && !directories.has(directory)) {
      directories.add(directory);
      directory = posix.dirname(directory);
    }
  }

  return directories;
};

/** 直下のファイル数が上限を超えたフォルダを集める。 */
export const findCrowdedDirectories = ({
  limit,
  paths,
}: DirectoryCheckInput): CrowdedDirectory[] =>
  [...Map.groupBy(new Set(paths), posix.dirname)]
    .filter(([directory]) => isChecked(directory))
    .map(([directory, files]) => ({
      directory,
      entries: files.filter(
        (path) => !UNCOUNTED_FILES.has(posix.basename(path)),
      ).length,
    }))
    .filter(({ entries }) => entries > limit)
    .toSorted((left, right) => (left.directory < right.directory ? -1 : 1));

const isBadDirectory = (directory: string): boolean => {
  const segments = directory.split("/");

  const nestedInTests = segments.slice(0, -1).includes("__tests__");
  const name = segments.at(-1) ?? "";

  return (
    nestedInTests ||
    !DIRECTORY_NAME.test(name) ||
    BANNED_DIRECTORY_NAMES.has(name)
  );
};

/** 名前の決まりに合わないフォルダと、__tests__ の中のフォルダを集める。 */
export const findBadDirectories = (paths: readonly string[]): string[] =>
  [...collectDirectories(paths)]
    .filter((directory) => isChecked(directory))
    .filter((directory) => isBadDirectory(directory))
    .toSorted();

const STORY_ROOT = "apps/storybook/src/";

const isTestFile = (path: string): boolean =>
  path.slice(STORY_ROOT.length).split("/").slice(0, -1).includes("__tests__");

/** story の置き場所の外の story と、置き場所の中の、story でもテストでもないファイルを集める。 */
export const findStrayStoryFiles = (paths: readonly string[]): string[] =>
  paths
    .filter((path) =>
      path.startsWith(STORY_ROOT)
        ? !STORY_FILE.test(path) && !isTestFile(path)
        : STORY_FILE.test(path),
    )
    .toSorted();
