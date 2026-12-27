import { describe, expect, test } from "bun:test";

import {
  diagnosticsOf,
  type Expected,
  lintFixture,
  lintFixturesBeforeAll,
} from "../fixture-lint";

lintFixturesBeforeAll();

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

describe("部品の className に渡す呼び出しと変数", () => {
  const callsFile = "invalid/packages/ui/src/class-calls/unchecked-calls.tsx";

  test("import した tv の関数と slots・その className の option(変数で渡すなら、受け取った className と呼び出し)・同じファイルの …ClassName(s) の変数と一覧の引き当てを、className と merge の引数に渡せること", () => {
    expect(
      lintFixture("valid/packages/ui/src/class-calls/checked-calls.tsx")
        .diagnostics,
    ).toEqual([]);
  });

  test("手で書いた関数・別の名前にした merge・中身を読めない merge の引数と className の option・名前の合わない変数・呼び出しで作る変数と一覧・文字列を置くか書き換える、変数で渡す option・作るときに class を足した、import した slots に診断を出すこと", () => {
    const expected: Expected[] = [
      [24, "部品の className には"],
      [25, "部品の className には"],
      [26, "部品の className には"],
      [27, "部品の className には"],
      [28, "部品の className には"],
      [29, "部品の className には"],
      [30, "部品の className には"],
      [31, "部品の className には"],
      [34, "部品の className には"],
      [35, "部品の className には"],
      [36, "部品の className には"],
    ];

    expect(
      diagnosticsOf(
        { file: callsFile, rule: "project(styling-boundary)" },
        expected,
      ),
    ).toEqual(expected);
  });

  test("…ClassNames の一覧の値と、tv の関数と slots に渡す class・className の option の class(配列の要素を含む)も、theme.css に無いものに診断を出すこと", () => {
    const expected: Expected[] = [
      [9, "Unknown class detected: unknown-class-probe"],
      [33, "Unknown class detected: unknown-class-probe"],
      [37, "Unknown class detected: unknown-class-probe"],
      [38, "Unknown class detected: unknown-class-probe"],
    ];

    expect(
      diagnosticsOf(
        { file: callsFile, rule: "better-tailwindcss(no-unknown-classes)" },
        expected,
      ),
    ).toEqual(expected);
  });

  test("`@analemma/ui` から import していない merge と tv の関数に、診断を出すこと", () => {
    const expected: Expected[] = [
      [9, "部品の className には"],
      [10, "部品の className には"],
    ];

    expect(
      diagnosticsOf(
        {
          file: "invalid/packages/ui/src/class-calls/fake-functions.tsx",
          rule: "project(styling-boundary)",
        },
        expected,
      ),
    ).toEqual(expected);
  });

  test("呼び出しに渡すオブジェクトの、計算する名前のキーに置いた文字列を、class と取り違えないこと", () => {
    expect(
      lintFixture("valid/packages/ui/src/class-calls/computed-keys.ts")
        .diagnostics,
    ).toEqual([]);
  });
});
