import { describe, expect, test } from "bun:test";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const ADMIN_ROOT = fileURLToPath(new URL("../", import.meta.url));

const sourceFiles = await Array.fromAsync(
  new Bun.Glob("src/**/*.{css,ts,tsx}").scan({ cwd: ADMIN_ROOT }),
);

describe("CSS の置き場所", () => {
  test("src/ のソースは .ts と .tsx だけにする(lint の設定が見る拡張子)", async () => {
    const all = await Array.fromAsync(
      new Bun.Glob("src/**/*").scan({ cwd: ADMIN_ROOT }),
    );

    expect(all.filter((path) => !/\.(?:ts|tsx|css|md)$/v.test(path))).toEqual(
      [],
    );
  });

  test("CSS のファイルは packages/ui/ にだけ置く", () => {
    expect(sourceFiles.filter((path) => path.endsWith(".css"))).toEqual([]);
  });

  test("パレットの変数は theme.css だけが読む", async () => {
    const readers = await Promise.all(
      sourceFiles.map(async (path) => ({
        path,
        text: await readFile(`${ADMIN_ROOT}${path}`, "utf8"),
      })),
    );

    expect(
      readers
        .filter(({ text }) => text.includes("--palette-"))
        .map(({ path }) => path),
    ).toEqual([]);
  });
});
