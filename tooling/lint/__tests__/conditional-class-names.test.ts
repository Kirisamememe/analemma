import { describe, expect, test } from "bun:test";

import { diagnosticsOf, type Expected, lintFixture } from "../fixture-lint";

const file = "invalid/packages/ui/src/conditional-class-name.tsx";

describe("その場の条件で選ぶ className", () => {
  test("部品と画面のコードの className に、条件とテンプレートリテラルで選ぶ文字列を渡せること", () => {
    for (const fixture of [
      "valid/packages/ui/src/conditional-class-name.tsx",
      "valid/apps/admin/src/routes/conditional-screen.tsx",
    ]) {
      expect(lintFixture(fixture).diagnostics).toEqual([]);
    }
  });

  test("条件の枝の class も、決まりの外と、theme.css に無いものに診断を出すこと", () => {
    expect(
      diagnosticsOf(
        { file, rule: "better-tailwindcss(no-restricted-classes)" },
        [[7, "余白は"]],
      ),
    ).toEqual([[7, "余白は"]]);
    expect(
      diagnosticsOf({ file, rule: "better-tailwindcss(no-unknown-classes)" }, [
        [7, "Unknown class detected: unknown-class-probe"],
      ]),
    ).toEqual([[7, "Unknown class detected: unknown-class-probe"]]);
  });

  test("条件の枝とテンプレートリテラルに置いた変数と、文字列を返す関数に診断を出すこと", () => {
    const expected: Expected[] = [
      [8, "部品の className には"],
      [9, "部品の className には"],
      [10, "部品の className には"],
      [11, "部品の className には"],
    ];

    expect(
      diagnosticsOf({ file, rule: "project(styling-boundary)" }, expected),
    ).toEqual(expected);
  });
});
