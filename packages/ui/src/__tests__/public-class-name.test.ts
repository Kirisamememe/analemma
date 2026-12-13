import { describe, expect, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";

const UI_SRC_DIR = resolve(import.meta.dirname, "..");

const NON_VISUAL_COMPONENTS = new Set([
  "Announcement",
  "FileTrigger",
  "FocusScope",
  "InertScope",
  "LoadingStatus",
  "OverlayLayer",
  "RefAnchor",
  "ToastProvider",
  "UiProvider",
  "VisuallyHidden",
]);

const collectIndexFiles = (directory: string): string[] => {
  const results: string[] = [];

  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const fullPath = join(directory, entry.name);

    if (entry.isDirectory()) {
      if (entry.name === "__tests__" || entry.name === "specimens") continue;

      results.push(...collectIndexFiles(fullPath));
    } else if (entry.name === "index.ts") {
      results.push(fullPath);
    }
  }

  return results;
};

type PublicComponent = {
  /** コンポーネント名。 */
  readonly name: string;
  /** 定義ファイルのパス。 */
  readonly filePath: string;
};

const collectPublicComponents = (): PublicComponent[] => {
  const components: PublicComponent[] = [];
  const seen = new Set<string>();

  const add = (name: string, filePath: string): void => {
    const key = `${name}:${filePath}`;

    if (seen.has(key)) return;

    seen.add(key);
    components.push({ name, filePath });
  };

  for (const indexPath of collectIndexFiles(UI_SRC_DIR)) {
    const content = readFileSync(indexPath, "utf8");
    const exportPattern = /export\s*\{([^\}]+)\}\s*from\s*["'](\.[^"']+)["']/gv;

    for (const match of content.matchAll(exportPattern)) {
      const specifiers = match[1] ?? "";
      const target = match[2] ?? "";
      const tsxPath = resolve(dirname(indexPath), `${target}.tsx`);

      let source: string;

      try {
        source = readFileSync(tsxPath, "utf8");
      } catch {
        continue;
      }

      for (const raw of specifiers.split(",")) {
        const cleaned = raw.trim();

        if (cleaned === "" || cleaned.startsWith("type ")) continue;

        const name = (cleaned.split(/\s+as\s+/v)[1] ?? cleaned).trim();

        if (/^[A-Z]/v.test(name) && source.includes(`export const ${name}`)) {
          add(name, tsxPath);
        }
      }
    }
  }

  const primitivesDir = join(UI_SRC_DIR, "primitives");

  for (const entry of readdirSync(primitivesDir, { withFileTypes: true })) {
    if (!entry.isFile() || !entry.name.endsWith(".tsx")) continue;

    const fullPath = join(primitivesDir, entry.name);
    const source = readFileSync(fullPath, "utf8");

    for (const match of source.matchAll(/export const ([A-Z][A-Za-z0-9]*)/gv)) {
      const name = match[1];

      if (name !== undefined) {
        add(name, fullPath);
      }
    }
  }

  return components;
};

const acceptsClassName = (filePath: string): boolean => {
  const source = readFileSync(filePath, "utf8");

  if (!/\bclassName\b/v.test(source)) return false;

  if (
    /import\s+(?:type\s+)?\{[^\}]*\bClassName\b[^\}]*\}\s*from\s*["']@analemma\/ui\/merge["']/v.test(
      source,
    )
  ) {
    return true;
  }

  const rootImport = source.match(/from\s*["'](\.\/[a-z\-]+-root)["']/v);

  if (rootImport?.[1] !== undefined) {
    const rootPath = resolve(dirname(filePath), `${rootImport[1]}.tsx`);

    return acceptsClassName(rootPath);
  }

  return false;
};

describe("公開コンポーネントの className 対応", () => {
  test("見た目を持つ公開コンポーネントはすべて ClassName 型の className を受け取れること", () => {
    const components = collectPublicComponents();

    expect(components.length).toBeGreaterThan(30);

    const missing = components
      .filter(({ name }) => !NON_VISUAL_COMPONENTS.has(name))
      .filter(({ filePath }) => !acceptsClassName(filePath))
      .map(
        ({ name, filePath }) => `${name} (${relative(UI_SRC_DIR, filePath)})`,
      );

    expect(missing).toEqual([]);
  });
});
