import { spawnSync } from "node:child_process";

import type { SourceFile } from "../structure/source-file";
import { resolveUiImport } from "./ui-modules";

/** 語彙を数える、ui の package と管理画面のソースの場所。 */
export const SOURCE_ROOTS = ["packages/ui/src", "apps/admin/src"];

const CSS_ENTRY = "packages/ui/src/app.css";
const SCRIPT = /\.tsx?$/v;
const EXCLUDED = /(?:^|\/)(?:__tests__|testing|specimens)\/|\.stories\.tsx?$/v;
const CSS_IMPORT = /^@import\s+"([^"]+)";?\s*$/v;
const SOURCE_DIRECTIVE = /^@source\s/v;
const MAX_BUFFER = 256 * 1024 * 1024;

/** 1つのコミットの、ui の package と管理画面のソースと、ui の CSS。 */
export type SourceTree = {
  /** ui の package と管理画面の `src/` の、テストと story を除いたソース。 */
  readonly files: readonly SourceFile[];
  /** ui の CSS の入口から、ui と管理画面の中の `@import` を書き込んだもの。 */
  readonly css: string;
};

/** git に渡す引数と標準入力。 */
type GitCommand = {
  /** git の引数。 */
  readonly args: readonly string[];
  /** 標準入力に渡す文字列。 */
  readonly input?: string | undefined;
};

/** 読むコミットと、ファイルのパス。 */
type BlobRequest = {
  /** 読むコミット。 */
  readonly revision: string;
  /** 読むファイルの、リポジトリの直下からのパス。 */
  readonly paths: readonly string[];
};

const git = (root: string, { args, input }: GitCommand): Buffer => {
  const result = spawnSync("git", args, {
    cwd: root,
    input,
    maxBuffer: MAX_BUFFER,
  });

  if (result.status !== 0) {
    throw new Error(
      `git ${args.join(" ")} が失敗した:${result.stderr.toString()}`,
    );
  }

  return result.stdout;
};

const readBlobs = (
  root: string,
  { paths, revision }: BlobRequest,
): ReadonlyMap<string, string> => {
  const output = git(root, {
    args: ["cat-file", "--batch"],
    input: paths.map((path) => `${revision}:${path}\n`).join(""),
  });

  const contents = new Map<string, string>();
  let offset = 0;

  for (const path of paths) {
    const headerEnd = output.indexOf(0x0a, offset);

    const size = Number(
      output.subarray(offset, headerEnd).toString().split(" ")[2],
    );

    contents.set(
      path,
      output.subarray(headerEnd + 1, headerEnd + 1 + size).toString(),
    );

    offset = headerEnd + 1 + size + 1;
  }

  return contents;
};

const inlineCss = (
  path: string,
  contents: ReadonlyMap<string, string>,
): string =>
  (contents.get(path) ?? "")
    .split("\n")
    .filter((line) => !SOURCE_DIRECTIVE.test(line))
    .map((line) => {
      const specifier = CSS_IMPORT.exec(line)?.[1];

      if (specifier === undefined || specifier === "tailwindcss") {
        return line;
      }

      const target = resolveUiImport(contents, {
        from: path,
        source: specifier,
      });

      return target === undefined ? "" : inlineCss(target, contents);
    })
    .join("\n");

/** コミットの中身から、ui の package と管理画面のソースと、ui の CSS を読む。 */
export const readSourceTree = (root: string, revision: string): SourceTree => {
  const paths = git(root, {
    args: [
      "ls-tree",
      "-r",
      "-z",
      "--name-only",
      revision,
      "--",
      ...SOURCE_ROOTS,
    ],
  })
    .toString()
    .split("\0")
    .filter(
      (path) =>
        (SCRIPT.test(path) && !EXCLUDED.test(path)) || path.endsWith(".css"),
    );

  const contents = readBlobs(root, { revision, paths });

  return {
    files: paths
      .filter((path) => SCRIPT.test(path))
      .map((path) => ({ path, text: contents.get(path) ?? "" })),
    css: inlineCss(CSS_ENTRY, contents),
  };
};
