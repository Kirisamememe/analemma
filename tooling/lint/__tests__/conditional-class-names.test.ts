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

  test("条件の枝・&& の右・テンプレートリテラルの補間の中の class も、決まりの外と、theme.css に無いものに診断を出すこと", () => {
    const restricted: Expected[] = [
      [7, "余白は"],
      [12, "余白は"],
      [13, "余白は"],
    ];

    const unknown: Expected[] = [
      [7, "Unknown class detected: unknown-class-probe"],
      [12, "Unknown class detected: unknown-class-probe"],
    ];

    expect(
      diagnosticsOf(
        { file, rule: "better-tailwindcss(no-restricted-classes)" },
        restricted,
      ),
    ).toEqual(restricted);
    expect(
      diagnosticsOf(
        { file, rule: "better-tailwindcss(no-unknown-classes)" },
        unknown,
      ),
    ).toEqual(unknown);
  });

  test("テンプレートリテラルの補間の中の文字列も、class の数を数えること", () => {
    const expected: Expected[] = [
      [15, "className の文字列に class が 9 個あります"],
    ];

    expect(
      diagnosticsOf(
        { file, rule: "project(max-classes-per-string)" },
        expected,
      ),
    ).toEqual(expected);
  });

  test("条件の枝とテンプレートリテラルに置いた変数・文字列を返す関数・補間につなげて作る class に診断を出すこと", () => {
    const expected: Expected[] = [
      [8, "部品の className には"],
      [9, "部品の className には"],
      [10, "部品の className には"],
      [11, "部品の className には"],
      [17, "部品の className には"],
      [18, "部品の className には"],
    ];

    expect(
      diagnosticsOf({ file, rule: "project(styling-boundary)" }, expected),
    ).toEqual(expected);
  });
});
