import { Glob } from "bun";
import { expect, test } from "bun:test";
import { fileURLToPath } from "node:url";
import { transformSync } from "oxc-transform-react";

const UI_ROOT = fileURLToPath(new URL("../", import.meta.url));
const NOT_PRODUCT = /__tests__\//v;

test("デザインシステムの製品のコードは、どのファイルも、React Compiler が診断を出さずに変換できる", async () => {
  const found = await Array.fromAsync(
    new Glob("src/**/*.{ts,tsx}").scan({ cwd: UI_ROOT }),
  );

  const paths = found.filter((path) => !NOT_PRODUCT.test(path));

  const diagnosed = await Promise.all(
    paths.map(async (path) => {
      const source = await Bun.file(`${UI_ROOT}${path}`).text();

      const { errors } = transformSync(path, source, {
        jsx: "preserve",
        reactCompiler: { reportDiagnostics: true },
      });

      return errors.map(({ message }) => `${path}: ${message}`);
    }),
  );

  expect(paths.length).toBeGreaterThan(50);
  expect(diagnosed.flat()).toEqual([]);
});
