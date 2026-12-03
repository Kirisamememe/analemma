import type { SourceFile } from "../source-file";
import { localImportsOf, UI_SOURCE } from "./local-imports";

/** テストとテストの部品だけが import できる場所。 */
export const TEST_ONLY_DIRECTORIES = [
  "apps/server/src/test-client/",
  "apps/server/src/platform/test-database/",
  "apps/server/src/features/auth/webauthn/fake-authenticator/",
  "apps/server/src/features/auth/webauthn/w3c-test-vectors/",
  "apps/admin/src/testing/",
  "packages/markdown-editor/src/testing/",
  "packages/markdown-theme/src/testing/",
];

const STORYBOOK_APP = "apps/storybook";
const TEST_SIDE_DIRECTORIES = ["/__tests__/"];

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

/** テストと story の外のファイルが、テストと story だけのものから import している先を返す。 */
export const findTestOnlyImports = ({ path, text }: SourceFile): string[] => {
  if (isTestSide(path)) {
    return [];
  }

  return localImportsOf({ path, text }).filter(
    (target) => isInside(target) || isStoryOnly(target),
  );
};
