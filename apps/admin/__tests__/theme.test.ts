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

  test("管理画面の CSS は src/app/app.css と src/app/animation.css だけに置く", () => {
    expect(
      sourceFiles.filter((path) => path.endsWith(".css")).toSorted(),
    ).toEqual(["src/app/animation.css", "src/app/app.css"]);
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

  test('data-top-bar の既定規則より後に data-top-bar="always" が定義されている', async () => {
    const appCss = await readFile(`${ADMIN_ROOT}src/app/app.css`, "utf8");
    const defaultIndex = appCss.indexOf(":root:has([data-top-bar])");
    const alwaysIndex = appCss.indexOf(':root:has([data-top-bar="always"])');

    expect(defaultIndex).toBeGreaterThan(-1);
    expect(alwaysIndex).toBeGreaterThan(defaultIndex);
  });
});
