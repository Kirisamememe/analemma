import { describe, expect, test } from "bun:test";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { AtRule, Rule, parse } from "postcss";

const UI_ROOT = fileURLToPath(new URL("../", import.meta.url));
const THEME = "src/theme.css";

const sourceFiles = await Array.fromAsync(
  new Bun.Glob("src/**/*.{css,ts,tsx}").scan({ cwd: UI_ROOT }),
);

const theme = await readFile(`${UI_ROOT}${THEME}`, "utf8");

const namesOf = (prefix: string): string[] =>
  [
    ...theme.matchAll(new RegExp(`--${prefix}-(?<name>[a-z0-9\\-]+):`, "gv")),
  ].map(({ groups }) => groups?.["name"] ?? "");

describe("CSS の置き場所", () => {
  test("src/ に置くファイルは .ts・.tsx・.css・.md だけにする(lint の設定が見る拡張子)", async () => {
    const all = await Array.fromAsync(
      new Bun.Glob("src/**/*").scan({ cwd: UI_ROOT }),
    );

    expect(all.filter((path) => !/\.(?:ts|tsx|css|md)$/v.test(path))).toEqual(
      [],
    );
  });

  test("パレットの変数は theme.css だけが読む", async () => {
    const readers = await Promise.all(
      sourceFiles
        .filter((path) => path !== THEME)
        .map(async (path) => ({
          path,
          text: await readFile(`${UI_ROOT}${path}`, "utf8"),
        })),
    );

    expect(
      readers
        .filter(({ text }) => text.includes("--palette-"))
        .map(({ path }) => path),
    ).toEqual([]);
  });
});

describe("theme.css の名前", () => {
  test("色の名前と、文字の大きさの名前が重複しない", () => {
    const colors = new Set(namesOf("color"));

    expect(colors.size).toBeGreaterThan(0);
    expect(namesOf("text").filter((name) => colors.has(name))).toEqual([]);
  });

  test("文字の大きさと行間は、同じ名前のスケールを持つ", () => {
    expect(namesOf("leading")).toEqual(namesOf("text"));
  });
});

describe("最小幅", () => {
  test("base の層で body に最小幅 360px を指定する", () => {
    const minWidths: string[] = [];

    parse(theme).walkDecls("min-width", (decl) => {
      const rule = decl.parent;

      if (
        rule instanceof Rule &&
        rule.selectors.includes("body") &&
        rule.parent instanceof AtRule &&
        rule.parent.name === "layer" &&
        rule.parent.params === "base"
      ) {
        minWidths.push(decl.value);
      }
    });

    expect(minWidths).toEqual(["360px"]);
  });

  test("data-top-bar の規則を theme.css に置かず管理画面側へ集約する", () => {
    expect(theme).not.toContain("data-top-bar");
  });
});
