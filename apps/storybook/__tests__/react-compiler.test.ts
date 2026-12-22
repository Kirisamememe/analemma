import { Glob } from "bun";
import { expect, test } from "bun:test";
import { fileURLToPath } from "node:url";
import { transformSync } from "oxc-transform-react";

const STORYBOOK_ROOT = fileURLToPath(new URL("../", import.meta.url));

test("Storybook の設定と見比べる表は、どのファイルも、React Compiler が診断を出さずに変換できる", async () => {
  const paths = await Array.fromAsync(
    new Glob("{.storybook,comparison-table}/**/*.{ts,tsx}").scan({
      cwd: STORYBOOK_ROOT,
      dot: true,
    }),
  );

  const diagnosed = await Promise.all(
    paths.map(async (path) => {
      const source = await Bun.file(`${STORYBOOK_ROOT}${path}`).text();

      const { errors } = transformSync(path, source, {
        jsx: "preserve",
        reactCompiler: { reportDiagnostics: true },
      });

      return errors.map(({ message }) => `${path}: ${message}`);
    }),
  );

  expect(paths.length).toBeGreaterThan(5);
  expect(diagnosed.flat()).toEqual([]);
});
