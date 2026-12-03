import type { SourceFile } from "../source-file";
import { localImportsOf } from "./local-imports";

/** テストの外のファイルが、フォルダの外のファイルを import しないフォルダ。 */
export const SELF_CONTAINED_DIRECTORIES = [
  "packages/markdown-parser/src/syntax/",
];

const TESTS = "/__tests__/";

/** 外を import しないフォルダのファイルが import している、そのフォルダの外のファイルを返す。 */
export const findOutwardImports = ({ path, text }: SourceFile): string[] => {
  const directory = SELF_CONTAINED_DIRECTORIES.find((root) =>
    path.startsWith(root),
  );

  if (directory === undefined || path.includes(TESTS)) {
    return [];
  }

  return localImportsOf({ path, text }).filter(
    (target) => !`${target}/`.startsWith(directory),
  );
};
