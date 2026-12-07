import { expect, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const repoRoot = join(import.meta.dirname, "../../..");

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

/** package.json と、依存を読む欄。 */
type DependencyFields = {
  /** package.json の場所。 */
  readonly path: string;
  /** 読む欄の名前。 */
  readonly fields: readonly string[];
};

const namesIn = ({ fields, path }: DependencyFields): string[] => {
  const manifest: unknown = JSON.parse(
    readFileSync(join(repoRoot, path), "utf8"),
  );

  return fields.flatMap((field) => {
    const section = isRecord(manifest) ? manifest[field] : undefined;

    return isRecord(section) ? Object.keys(section) : [];
  });
};

const dependencyNamesOf = (packageJsonPath: string): string[] =>
  namesIn({
    path: packageJsonPath,
    fields: ["dependencies", "devDependencies", "peerDependencies"],
  });

test("ui の package は、ほかのワークスペースに依存しないこと", () => {
  const names = dependencyNamesOf("packages/ui/package.json");

  expect(names.length).toBeGreaterThan(0);
  expect(names.filter((name) => name.startsWith("@analemma/"))).toEqual([]);
});

test("markdown-parser の package は、ほかのワークスペースに依存しないこと", () => {
  const names = dependencyNamesOf("packages/markdown-parser/package.json");

  expect(names.length).toBeGreaterThan(0);
  expect(names.filter((name) => name.startsWith("@analemma/"))).toEqual([]);
});

test("markdown-html の package は、markdown-parser・markdown-theme のほかのワークスペースに依存しないこと", () => {
  const names = dependencyNamesOf("packages/markdown-html/package.json");

  expect(names.length).toBeGreaterThan(0);
  expect(
    names.filter(
      (name) =>
        name.startsWith("@analemma/") &&
        name !== "@analemma/markdown-parser" &&
        name !== "@analemma/markdown-theme",
    ),
  ).toEqual([]);
});

test("markdown-theme の package は、ほかのワークスペースに依存しないこと", () => {
  const names = dependencyNamesOf("packages/markdown-theme/package.json");

  expect(names.length).toBeGreaterThan(0);
  expect(names.filter((name) => name.startsWith("@analemma/"))).toEqual([]);
});

test("markdown-editor の package は、markdown-parser・markdown-theme のほかのワークスペースに依存しないこと", () => {
  const names = dependencyNamesOf("packages/markdown-editor/package.json");

  expect(names.length).toBeGreaterThan(0);
  expect(
    names.filter(
      (name) =>
        name.startsWith("@analemma/") &&
        name !== "@analemma/markdown-parser" &&
        name !== "@analemma/markdown-theme",
    ),
  ).toEqual([]);
});

test("directives の package は、markdown-parser・markdown-html・markdown-editor のほかのワークスペースに依存しないこと", () => {
  const names = dependencyNamesOf("packages/directives/package.json");

  expect(names.length).toBeGreaterThan(0);
  expect(
    names.filter(
      (name) =>
        name.startsWith("@analemma/") &&
        name !== "@analemma/markdown-parser" &&
        name !== "@analemma/markdown-html" &&
        name !== "@analemma/markdown-editor",
    ),
  ).toEqual([]);
});

test("directives の package は、開発のときだけ、markdown-editor に依存すること", () => {
  expect(
    namesIn({
      path: "packages/directives/package.json",
      fields: ["dependencies", "peerDependencies"],
    }).filter((name) => name.startsWith("@analemma/")),
  ).toEqual(["@analemma/markdown-html", "@analemma/markdown-parser"]);
});

test("contract の package は、ほかのワークスペースに依存しないこと", () => {
  const names = dependencyNamesOf("packages/contract/package.json");

  expect(names.length).toBeGreaterThan(0);
  expect(names.filter((name) => name.startsWith("@analemma/"))).toEqual([]);
});

test("client の package は、contract 以外のワークスペースに依存しないこと", () => {
  const names = dependencyNamesOf("packages/client/package.json");

  expect(names.length).toBeGreaterThan(0);
  expect(
    names.filter(
      (name) => name.startsWith("@analemma/") && name !== "@analemma/contract",
    ),
  ).toEqual([]);
});

test("どのワークスペースも server に依存しないこと", () => {
  const roots = ["apps", "packages"];

  const dependents = roots
    .flatMap((root) =>
      readdirSync(join(repoRoot, root), { withFileTypes: true })
        .filter((entry) => entry.isDirectory())
        .map((entry) => `${root}/${entry.name}/package.json`),
    )
    .filter(
      (path) =>
        path !== "apps/server/package.json" &&
        dependencyNamesOf(path).includes("@analemma/server"),
    );

  expect(dependents).toEqual([]);
});
