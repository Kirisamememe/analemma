import { posix } from "node:path";
import { parseSync } from "oxc-parser";

import type { SourceFile } from "../source-file";

const SOURCE_EXTENSION = /\.(?:[cm]?[jt]s|[jt]sx)$/v;
const SOURCE_ALIAS = "@/";

const SOURCE_ALIAS_WORKSPACES = ["apps/admin", "apps/server"];
const UI_PACKAGE = "@analemma/ui/";
const PACKAGE_TESTING = /^@analemma\/(?<name>[\w\-]+)\/testing$/v;

/** ui の package の `src/` の、リポジトリの直下からのパス。 */
export const UI_SOURCE = "packages/ui/src";

const resolveLocalPath = (
  path: string,
  request: string,
): string | undefined => {
  if (request.startsWith(".")) {
    return posix.join(posix.dirname(path), request);
  }

  if (request.startsWith(UI_PACKAGE)) {
    return posix.join(UI_SOURCE, request.slice(UI_PACKAGE.length));
  }

  const testing = PACKAGE_TESTING.exec(request)?.groups?.["name"];

  if (testing !== undefined) {
    return posix.join("packages", testing, "src/testing");
  }

  if (request.startsWith(SOURCE_ALIAS)) {
    const workspace = SOURCE_ALIAS_WORKSPACES.find((root) =>
      path.startsWith(`${root}/`),
    );

    if (workspace !== undefined) {
      return posix.join(workspace, "src", request.slice(SOURCE_ALIAS.length));
    }
  }

  return undefined;
};

/** import と re-export が指す、リポジトリの中のファイルのパス(拡張子を除く)を返す。 */
export const localImportsOf = ({ path, text }: SourceFile): string[] => {
  const { module } = parseSync(path, text);

  const requests = [
    ...module.staticImports.map(({ moduleRequest }) => moduleRequest.value),
    ...module.staticExports.flatMap(({ entries }) =>
      entries.flatMap(({ moduleRequest }) =>
        moduleRequest === null ? [] : [moduleRequest.value],
      ),
    ),
  ];

  return requests
    .map((request) => resolveLocalPath(path, request))
    .filter((target) => target !== undefined)
    .map((target) => target.replace(SOURCE_EXTENSION, ""));
};
