import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

import { unpatchedDependencies } from "../patched-dependencies";

const repoRoot = join(import.meta.dir, "../../..");

const MANIFEST = {
  patchedDependencies: { "@scope/name@1.2.3": "patches/name.patch" },
};

const lockfileWith = (...entries: readonly string[]): string =>
  [
    "{",
    '  "patchedDependencies": {',
    '    "@scope/name@1.2.3": "patches/name.patch",',
    "  },",
    '  "packages": {',
    ...entries,
    "  }",
    "}",
  ].join("\n");

describe("パッチを当てた依存のバージョン", () => {
  test("このリポジトリの lockfile で、パッチを当てた依存が、パッチと同じバージョンだけに解決されていること", () => {
    const manifest: unknown = JSON.parse(
      readFileSync(join(repoRoot, "package.json"), "utf8"),
    );

    expect(
      unpatchedDependencies({
        manifest,
        lockfile: readFileSync(join(repoRoot, "bun.lock"), "utf8"),
      }),
    ).toEqual([]);
  });

  test("lockfile でパッチと同じバージョンだけに解決されていれば、何も返さないこと", () => {
    expect(
      unpatchedDependencies({
        manifest: MANIFEST,
        lockfile: lockfileWith('    "@scope/name": ["@scope/name@1.2.3"],'),
      }),
    ).toEqual([]);
  });

  test("依存を上げて、lockfile でパッチと違うバージョンに解決されていれば、その依存を返すこと", () => {
    expect(
      unpatchedDependencies({
        manifest: MANIFEST,
        lockfile: lockfileWith('    "@scope/name": ["@scope/name@1.3.0"],'),
      }),
    ).toEqual(["@scope/name@1.2.3"]);
  });

  test("依存を外して、lockfile でどのバージョンにも解決されていなければ、その依存を返すこと", () => {
    expect(
      unpatchedDependencies({
        manifest: MANIFEST,
        lockfile: lockfileWith('    "@scope/other": ["@scope/other@1.2.3"],'),
      }),
    ).toEqual(["@scope/name@1.2.3"]);
  });

  test("lockfile で、別の依存の下に違うバージョンも解決されていれば、その依存を返すこと", () => {
    expect(
      unpatchedDependencies({
        manifest: MANIFEST,
        lockfile: lockfileWith(
          '    "@scope/name": ["@scope/name@1.2.3"],',
          '    "other/@scope/name": ["@scope/name@1.0.0"],',
        ),
      }),
    ).toEqual(["@scope/name@1.2.3"]);
  });
});
