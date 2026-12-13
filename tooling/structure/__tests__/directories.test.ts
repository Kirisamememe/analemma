import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

import drizzleConfig from "../../../apps/server/drizzle.config";
import {
  GENERATED_DIRECTORIES,
  findBadDirectories,
  findCrowdedDirectories,
  findStrayStoryFiles,
} from "../directories";

const tenFiles = (directory: string) =>
  Array.from(
    { length: 10 },
    (_, index) => `${directory}/file-${String(index)}.ts`,
  );

describe("フォルダごとのファイル数", () => {
  test("直下にファイルが10個あっても、サブフォルダは数えないこと", () => {
    const paths = [...tenFiles("src"), "src/inner/a.ts", "src/.config/b.ts"];

    expect(findCrowdedDirectories({ limit: 10, paths })).toEqual([]);
  });

  test("直下にファイルが11個あるサブフォルダだけを返すこと", () => {
    const paths = [
      ...tenFiles("src"),
      ...tenFiles("src/inner"),
      "src/inner/extra.ts",
    ];

    expect(findCrowdedDirectories({ limit: 10, paths })).toEqual([
      { directory: "src/inner", entries: 11 },
    ]);
  });

  test("指定した4つの文書は数えないこと", () => {
    const paths = [
      "src/a.ts",
      "src/__tests__/a.test.ts",
      "src/AGENTS.md",
      "src/CLAUDE.md",
      "src/DECISIONS.md",
      "src/README.md",
    ];

    expect(findCrowdedDirectories({ limit: 1, paths })).toEqual([]);
  });

  test("リポジトリの直下と、. で始まるフォルダの中は、件数を検査しないこと", () => {
    const paths = [
      "a.ts",
      "b.ts",
      ".github/workflows/a.yml",
      ".github/workflows/b.yml",
    ];

    expect(findCrowdedDirectories({ limit: 1, paths })).toEqual([]);
  });
});

describe("フォルダの名前", () => {
  test("kebab-case でない名前を返すこと", () => {
    const paths = [
      "src/myFeature/inner/a.ts",
      "src/my_feature/a.ts",
      "src/ok-name/a.ts",
    ];

    expect(findBadDirectories(paths)).toEqual([
      "src/myFeature",
      "src/my_feature",
    ]);
  });

  test("__tests__ の中のフォルダを返すこと", () => {
    const paths = ["src/__tests__/deep/a.test.ts", "src/__tests__/b.test.ts"];

    expect(findBadDirectories(paths)).toEqual(["src/__tests__/deep"]);
  });

  test("__tests__ と、. で始まるフォルダは受け入れること", () => {
    const paths = ["src/__tests__/a.test.ts", ".claude/settings.json"];

    expect(findBadDirectories(paths)).toEqual([]);
  });

  test("何でも入る禁止されたフォルダ名を返すこと", () => {
    const paths = [
      "apps/server/src/shared/a.ts",
      "apps/server/src/common/a.ts",
      "apps/server/src/utils/a.ts",
      "apps/admin/src/misc/a.ts",
      "packages/ui/src/others/a.ts",
      "apps/server/src/features/images/a.ts",
    ];

    expect(findBadDirectories(paths)).toEqual([
      "apps/admin/src/misc",
      "apps/server/src/common",
      "apps/server/src/shared",
      "apps/server/src/utils",
      "packages/ui/src/others",
    ]);
  });
});

describe("story の置き場所", () => {
  test("部品の隣の __stories__ は、どこにあっても返すこと", () => {
    const paths = [
      "packages/ui/src/__stories__/a.stories.tsx",
      "apps/storybook/src/ui/__stories__/a.stories.tsx",
    ];

    expect(findBadDirectories(paths)).toEqual([
      "apps/storybook/src/ui/__stories__",
      "packages/ui/src/__stories__",
    ]);
  });

  test("story も件数に数えること", () => {
    const paths = [
      "apps/storybook/src/ui/a.stories.tsx",
      "apps/storybook/src/ui/b.stories.ts",
      "apps/storybook/src/ui/__tests__/a.test.ts",
      "apps/storybook/src/ui/panel/a.stories.ts",
    ];

    expect(findCrowdedDirectories({ limit: 1, paths })).toEqual([
      { directory: "apps/storybook/src/ui", entries: 2 },
    ]);
  });

  test("apps/storybook/src の外の story と、その中の story でもテストでもないファイルを返すこと", () => {
    const paths = [
      "apps/storybook/src/ui/a.stories.tsx",
      "apps/storybook/src/ui/b.stories.ts",
      "apps/storybook/src/ui/helper.ts",
      "apps/storybook/src/__tests__/a.test.tsx",
      "packages/ui/src/a.stories.tsx",
      "packages/ui/src/b.stories.ts",
    ];

    expect(findStrayStoryFiles(paths)).toEqual([
      "apps/storybook/src/ui/helper.ts",
      "packages/ui/src/a.stories.tsx",
      "packages/ui/src/b.stories.ts",
    ]);
  });
});

describe("drizzle-kit が書き出す migration のフォルダ", () => {
  const migrations = Array.from(
    { length: 11 },
    (_, index) =>
      `apps/server/src/db/migrations/202611210702${String(index).padStart(2, "0")}_create-notes/migration.sql`,
  );

  test("中は、名前も数も検査しないこと", () => {
    const paths = [
      ...migrations,
      "apps/server/src/db/migrations/20261121070200_create-notes/snapshot.json",
    ];

    expect(findCrowdedDirectories({ limit: 1, paths })).toEqual([]);
    expect(findBadDirectories(migrations)).toEqual([]);
  });

  test("親のフォルダでは直下のファイルだけを数えること", () => {
    const paths = [
      ...migrations,
      "apps/server/src/db/migrate.ts",
      "apps/server/src/db/client.ts",
    ];

    expect(findCrowdedDirectories({ limit: 1, paths })).toContainEqual({
      directory: "apps/server/src/db",
      entries: 2,
    });
  });

  test("ほかのフォルダは、名前が似ていても検査すること", () => {
    const paths = [
      "apps/server/src/db/migrations-old/20261121070200_create-notes/migration.sql",
      "apps/server/src/db/schema/20261121070200_create-notes/notes.ts",
      "apps/admin/src/db/migrations/20261121070200_create-notes/migration.sql",
    ];

    expect(findBadDirectories(paths)).toEqual([
      "apps/admin/src/db/migrations/20261121070200_create-notes",
      "apps/server/src/db/migrations-old/20261121070200_create-notes",
      "apps/server/src/db/schema/20261121070200_create-notes",
    ]);
  });
});

test("drizzle-kit の書き出し先を、生成物のフォルダとして、検査からも整形からも外していること", () => {
  const out = join("apps/server", drizzleConfig.out ?? "");

  const oxfmt: unknown = JSON.parse(
    readFileSync(join(import.meta.dirname, "../../../.oxfmtrc.json"), "utf8"),
  );

  const ignorePatterns =
    typeof oxfmt === "object" &&
    oxfmt !== null &&
    "ignorePatterns" in oxfmt &&
    Array.isArray(oxfmt.ignorePatterns)
      ? oxfmt.ignorePatterns
      : [];

  expect(GENERATED_DIRECTORIES).toContain(out);
  expect(ignorePatterns).toContain(`${out}/**`);
});
