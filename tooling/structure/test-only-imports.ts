import { posix } from "node:path";
import { parseSync } from "oxc-parser";

import type { SourceFile } from "./source-file";

/** テストとテストの部品だけが import できる場所。 */
export const TEST_ONLY_DIRECTORIES = [
  "apps/server/src/test-client/",
  "apps/server/src/platform/test-database/",
  "apps/server/src/features/auth/webauthn/fake-authenticator/",
  "apps/server/src/features/auth/webauthn/w3c-test-vectors/",
  "apps/admin/src/testing/",
];

const STORYBOOK_APP = "apps/storybook";
const TEST_SIDE_DIRECTORIES = ["/__tests__/"];
const SOURCE_EXTENSION = /\.(?:[cm]?[jt]s|[jt]sx)$/v;
const SOURCE_ALIAS = "@/";

const SOURCE_ALIAS_WORKSPACES = ["apps/admin", "apps/server"];
const UI_ALIAS = "@/ui/";
const UI_PACKAGE = "@analemma/ui/";
const UI_SOURCE = "packages/ui/src";
const UI_ALIAS_WORKSPACES = ["apps/admin", "packages/ui"];

/** テストの側・Storybook のアプリだけが import できるもの。 */
const STORY_ONLY = [`${UI_SOURCE}/specimens/`, `${STORYBOOK_APP}/`];

const isInside = (path: string): boolean =>
  TEST_ONLY_DIRECTORIES.some((directory) => `${path}/`.startsWith(directory));

const isStoryOnly = (path: string): boolean =>
  STORY_ONLY.some((part) => `${path}/`.includes(part));

const isTestSide = (path: string): boolean =>
  path.startsWith(`${STORYBOOK_APP}/`) ||
  TEST_SIDE_DIRECTORIES.some((directory) => path.includes(directory)) ||
  isInside(path);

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

  if (
    request.startsWith(UI_ALIAS) &&
    UI_ALIAS_WORKSPACES.some((root) => path.startsWith(`${root}/`))
  ) {
    return posix.join(UI_SOURCE, request.slice(UI_ALIAS.length));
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

/** テストと story の外のファイルが、テストと story だけのものから import している先を返す。 */
export const findTestOnlyImports = ({ path, text }: SourceFile): string[] => {
  if (isTestSide(path)) {
    return [];
  }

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
    .map((target) => target.replace(SOURCE_EXTENSION, ""))
    .filter((target) => isInside(target) || isStoryOnly(target));
};
