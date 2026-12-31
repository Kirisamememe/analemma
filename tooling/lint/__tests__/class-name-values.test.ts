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

  test("条件の枝・&& の右辺・テンプレートリテラルの補間の中でも、決まりに合わない class と、theme.css に無い class に診断を出すこと", () => {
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

  test("import した tv の関数と slots・その className の option・同じファイルの …ClassName(s) の変数(呼び出しの結果を含む)と、文字列の一覧をキーで参照する式を、className と merge の引数に渡せること", () => {
    expect(
      lintFixture("valid/packages/ui/src/class-calls/checked-calls.tsx")
        .diagnostics,
    ).toEqual([]);
  });

  test("手で書いた関数・別の名前にした merge・中身を読めない merge の引数と className の option・名前の合わない変数・手で書いた関数で作る変数と一覧・変数で渡す option・作るときに class を足した、import した slots に診断を出すこと", () => {
    const expected: Expected[] = [
      [22, "部品の className には"],
      [23, "部品の className には"],
      [24, "部品の className には"],
      [25, "部品の className には"],
      [26, "部品の className には"],
      [27, "部品の className には"],
      [28, "部品の className には"],
      [29, "部品の className には"],
      [32, "部品の className には"],
      [33, "部品の className には"],
      [34, "部品の className には"],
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
      [31, "Unknown class detected: unknown-class-probe"],
      [35, "Unknown class detected: unknown-class-probe"],
      [36, "Unknown class detected: unknown-class-probe"],
    ];

    expect(
      diagnosticsOf(
        { file: callsFile, rule: "better-tailwindcss(no-unknown-classes)" },
        expected,
      ),
    ).toEqual(expected);
  });

  test("中身を読めない呼び出しを入れた変数・名前の合わない変数・自分や、後で宣言した変数を指す変数に診断を出し、呼び出しの中の class も調べること", () => {
    const variablesFile =
      "invalid/packages/ui/src/class-calls/call-variables.tsx";

    const expected: Expected[] = [
      [18, "部品の className には"],
      [19, "部品の className には"],
      [20, "部品の className には"],
      [21, "部品の className には"],
      [22, "部品の className には"],
      [23, "部品の className には"],
    ];

    const unknown: Expected[] = [
      [14, "Unknown class detected: unknown-class-probe"],
    ];

    expect(
      diagnosticsOf(
        { file: variablesFile, rule: "project(styling-boundary)" },
        expected,
      ),
    ).toEqual(expected);
    expect(
      diagnosticsOf(
        { file: variablesFile, rule: "better-tailwindcss(no-unknown-classes)" },
        unknown,
      ),
    ).toEqual(unknown);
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

describe("部品の className に渡す配列と、受け取った className", () => {
  test("部品の className に配列リテラルと受け取った className の転送を許すこと", () => {
    for (const fixture of [
      "valid/packages/ui/src/array-and-forward.tsx",
      "valid/packages/ui/src/props-class-name.tsx",
      "valid/packages/ui/src/renamed-class-name.tsx",
    ]) {
      expect(lintFixture(fixture).diagnostics).toEqual([]);
    }
  });

  test("配列内の不明・禁止・長すぎる class と、受け取った props 以外の変数参照に診断を出すこと", () => {
    const arrayFile = "invalid/packages/ui/src/array-and-forward.tsx";

    expect(
      diagnosticsOf(
        { file: arrayFile, rule: "better-tailwindcss(no-restricted-classes)" },
        [[8, "余白は"]],
      ),
    ).toEqual([[8, "余白は"]]);
    expect(
      diagnosticsOf(
        { file: arrayFile, rule: "better-tailwindcss(no-unknown-classes)" },
        [[8, "Unknown class detected: unknown-class-probe"]],
      ),
    ).toEqual([[8, "Unknown class detected: unknown-class-probe"]]);
    expect(
      diagnosticsOf(
        { file: arrayFile, rule: "project(max-classes-per-string)" },
        [[11, "className の文字列に class が 9 個あります"]],
      ),
    ).toEqual([[11, "className の文字列に class が 9 個あります"]]);

    const boundaryExpected: Expected[] = [
      [14, "部品の className には"],
      [15, "部品の className には"],
      [16, "部品の className には"],
    ];

    expect(
      diagnosticsOf(
        { file: arrayFile, rule: "project(styling-boundary)" },
        boundaryExpected,
      ),
    ).toEqual(boundaryExpected);
  });
});
