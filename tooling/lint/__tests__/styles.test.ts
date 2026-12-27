import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

import {
  COLOR_USAGE,
  SPACING_SCALE,
  TEXT_PAIRS,
} from "../config/admin-classes";
import {
  diagnosticsOf,
  type Expected,
  lintFixture,
  lintFixturesBeforeAll,
  ruleIdsOf,
} from "../fixture-lint";

lintFixturesBeforeAll();

const RESTRICTED = "better-tailwindcss(no-restricted-classes)";
const BOUNDARY = "project(styling-boundary)";

describe("デザインシステムの部品の class", () => {
  const file = "invalid/packages/ui/src/restricted-classes.tsx";

  test("決まりに合わない class ごとに、決まりの文言で1件ずつ診断を出すこと", () => {
    const expected: Expected[] = [
      [4, "任意の値"],
      [5, "任意の値"],
      [6, "CSS 変数を直接読める"],
      [7, "dark: は使いません"],
      [8, "dark: は使いません"],
      [9, "!(!important)は使いません"],
      [10, "!(!important)は使いません"],
      [11, "状態は theme.css の is-*:"],
      [12, "状態は theme.css の is-*:"],
      [13, "重ね順は"],
      [14, "outline-none の代わりに"],
      [15, "余白は"],
      [16, "余白は"],
      [17, "上下の正の margin は使わず"],
      [18, "space-x/y は使わず"],
      [19, "行間は"],
      [20, "文字の大きさは、行間と組"],
      [21, "文字の大きさと太さは"],
      [22, "文字の大きさと太さは"],
      [23, "theme.css に無い値"],
      [24, "theme.css に無い値"],
      [25, "theme.css に無い値"],
      [26, "面の色"],
      [27, "色の不透明度は"],
      [28, "色の不透明度は"],
      [29, "色の不透明度は"],
      [30, "surface は bg"],
      [31, "focus は class にせず"],
      [32, "focus は class にせず"],
      [33, "状態は theme.css の is-*:"],
      [34, "上下の正の margin は使わず"],
      [35, "文字の大きさは、theme.css の目盛りで"],
      [36, "文字の太さは"],
      [37, "danger-strong は bg"],
      [38, "on-danger-strong は text"],
      [39, "fg-muted は text"],
      [41, "余白は"],
      [42, "余白は"],
      [43, "余白は"],
      [44, "余白は"],
      [45, "余白は"],
      [46, "文字の大きさと太さは"],
      [47, "primary は bg・border"],
    ];

    expect(diagnosticsOf({ file, rule: RESTRICTED }, expected)).toEqual(
      expected,
    );
  });

  test("入力を受ける部品の枠の色(line-strong)は、ui/primitives/ の外の部品で使うと診断を出すこと", () => {
    const outside = [
      "invalid/packages/ui/src/layout/framed.tsx",
      "invalid/apps/admin/src/features/pages/ui/framed-row.tsx",
    ];

    expect(
      outside.map((outsideFile) =>
        diagnosticsOf({ file: outsideFile, rule: RESTRICTED }, [
          [3, "line-strong は、ui/primitives/"],
        ]),
      ),
    ).toEqual(outside.map(() => [[3, "line-strong は、ui/primitives/"]]));
  });

  test("ui/primitives/ の中でも、line-strong は border のほかに使うと診断を出すこと", () => {
    const expected: Expected[] = [
      [4, "line-strong は border"],
      [5, "line-strong は border"],
    ];

    expect(
      diagnosticsOf(
        {
          file: "invalid/packages/ui/src/primitives/strong-fill.tsx",
          rule: RESTRICTED,
        },
        expected,
      ),
    ).toEqual(expected);
  });

  test("面の縁を outline の色で手書きすると、代わりに使う縁を添えて診断を出すこと", () => {
    const expected: Expected[] = [
      [3, "fg は text・fill・stroke・bg の色にだけ使います。ほかの中身の上に"],
      [4, "line は border・divide の色にだけ使います。ほかの中身の上に"],
    ];

    expect(
      diagnosticsOf(
        {
          file: "invalid/packages/ui/src/primitives/overlays/dialog.tsx",
          rule: RESTRICTED,
        },
        expected,
      ),
    ).toEqual(expected);
  });

  test("画像ビューアでは、画像の隣に来る線を border で描くと診断を出すこと", () => {
    const expected: Expected[] = [
      [3, "画像ビューアの線は"],
      [4, "画像ビューアの線は"],
      [5, "画像ビューアの線は"],
    ];

    expect(
      diagnosticsOf(
        {
          file: "invalid/apps/admin/src/features/images/ui/viewer/bordered-bar.tsx",
          rule: RESTRICTED,
        },
        expected,
      ),
    ).toEqual(expected);
  });

  test("領域の縁を、Overlay の直下の Separator で描くと、条件や Fragment を挟んでも診断を出すこと", () => {
    const expected: Expected[] = [
      [15, "Separator は、並べた2つのものの間に置く線です"],
      [17, "Separator は、並べた2つのものの間に置く線です"],
      [21, "Separator は、並べた2つのものの間に置く線です"],
    ];

    expect(
      diagnosticsOf(
        {
          file: "invalid/apps/admin/src/features/pages/ui/separator-edge.tsx",
          rule: "project(no-separator-in-overlay)",
        },
        expected,
      ),
    ).toEqual(expected);
  });

  test("theme.css に無い class に診断を出すこと", () => {
    expect(ruleIdsOf(lintFixture(file))).toContain(
      "better-tailwindcss(no-unknown-classes)",
    );
  });

  test("文字の役割の対応では、決めていない大きさと行間の組と、数値の太さと、container query に診断を出すこと", () => {
    const expected: Expected[] = [
      [7, "文字の大きさと行間の組は"],
      [8, "文字の大きさと行間の組は"],
      [9, "文字の太さは"],
      [10, "文字の大きさと行間の組は"],
      [11, "container query"],
      [12, "@container の定義は"],
    ];

    expect(
      diagnosticsOf(
        {
          file: "invalid/packages/ui/src/typography/styles.ts",
          rule: RESTRICTED,
        },
        expected,
      ),
    ).toEqual(expected);
  });

  test.each([
    { label: "受け取った props", line: 33 },
    { label: "受け取った props の残り", line: 34 },
    { label: "ほかのファイルの値", line: 35 },
    { label: "React Aria 以外の hook の戻り値", line: 36 },
    { label: "let で宣言した変数", line: 37 },
    { label: "見た目の props を返しうる React Aria の hook の値", line: 38 },
    { label: "ほかの関数に渡した React Aria の hook の値", line: 39 },
    { label: "受け取った props を中に spread したオブジェクト", line: 40 },
    { label: "プロパティを後から書き換えた const のオブジェクト", line: 41 },
    { label: "style を含むオブジェクト", line: 42 },
    { label: "…ClassName を含むオブジェクト", line: 43 },
    { label: "キーを読めない計算プロパティ", line: 44 },
    { label: "片方の枝に className がある条件", line: 45 },
  ])("$label の spread に診断を出すこと", ({ line }) => {
    const found = diagnosticsOf(
      {
        file: "invalid/packages/ui/src/primitives/forwarded-props.tsx",
        rule: BOUNDARY,
      },
      [[line, "JSX の props に spread できるのは"]],
    );

    expect(found.filter(([at]) => at === line)).toEqual([
      [line, "JSX の props に spread できるのは"],
    ]);
  });

  test("同じファイルの const に書いた、className と style を含まないオブジェクトと、確かめてある React Aria の hook の値の spread は止めないこと", () => {
    expect(
      diagnosticsOf(
        {
          file: "valid/packages/ui/src/primitives/plain-spread.tsx",
          rule: BOUNDARY,
        },
        [],
      ),
    ).toEqual([]);
  });

  test("style と className と spread の、検査できない形に診断を出すこと", () => {
    const expected: Expected[] = [
      [8, "style に書けるのは"],
      [9, "style には、その場に"],
      [10, "部品の className には"],
      [11, "部品の className には"],
      [12, "JSX の props に spread できるのは"],
    ];

    expect(
      diagnosticsOf(
        { file: "invalid/packages/ui/src/styled.tsx", rule: BOUNDARY },
        expected,
      ),
    ).toEqual(expected);
  });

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
      diagnosticsOf({ file: arrayFile, rule: RESTRICTED }, [[8, "余白は"]]),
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
      diagnosticsOf({ file: arrayFile, rule: BOUNDARY }, boundaryExpected),
    ).toEqual(boundaryExpected);
  });
});

describe("プラグインの、制限のほかのルール", () => {
  test("効き目のぶつかり・重なり・古い class・余分な空白・canonical でない class・並びに診断を出すこと", () => {
    const rules = new Set(
      ruleIdsOf(lintFixture("invalid/packages/ui/src/plugin-rules.tsx")),
    );

    expect(
      [
        "no-conflicting-classes",
        "no-duplicate-classes",
        "no-deprecated-classes",
        "no-unnecessary-whitespace",
        "enforce-canonical-classes",
        "enforce-consistent-class-order",
      ].filter((rule) => !rules.has(`better-tailwindcss(${rule})`)),
    ).toEqual([]);
  });
});

describe("class を探す場所", () => {
  test("名前が ClassNames で終わる変数と、merge の呼び出しの class も検査すること", () => {
    const expected: Expected[] = [
      [4, "余白は"],
      [7, "余白は"],
    ];

    expect(
      diagnosticsOf(
        {
          file: "invalid/packages/ui/src/selector-classes.ts",
          rule: RESTRICTED,
        },
        expected,
      ),
    ).toEqual(expected);
  });

  test("名前が ClassName で終わる属性の class も検査すること", () => {
    const expected: Expected[] = [[14, "余白は"]];

    expect(
      diagnosticsOf(
        {
          file: "invalid/packages/ui/src/selector-attribute.tsx",
          rule: RESTRICTED,
        },
        expected,
      ),
    ).toEqual(expected);
  });
});

describe("検査の設定と theme.css", () => {
  const theme = readFileSync(
    join(import.meta.dirname, "../../../packages/ui/src/theme.css"),
    "utf8",
  );

  const namesOf = (prefix: string): string[] => [
    ...new Set(
      [
        ...theme.matchAll(
          new RegExp(`--${prefix}-(?<name>[a-z0-9\\-]+):`, "gv"),
        ),
      ].map(({ groups }) => groups?.["name"] ?? ""),
    ),
  ];

  test("theme.css の色に、どれも使ってよい utility を決めてある", () => {
    expect(Object.keys(COLOR_USAGE).toSorted()).toEqual(
      namesOf("color").toSorted(),
    );
  });

  test("文字の役割の組は、theme.css の目盛りの名前で書く", () => {
    const scale = new Set(namesOf("text"));

    expect(
      TEXT_PAIRS.flatMap((pair) => pair.split("/")).filter(
        (name) => !scale.has(name),
      ),
    ).toEqual([]);
  });

  test("gap の目盛りは、packages/ui/src/layout/space.ts と一致する", () => {
    const space = readFileSync(
      join(import.meta.dirname, "../../../packages/ui/src/layout/space.ts"),
      "utf8",
    );

    const gapScales = [
      ...new Set(
        [...space.matchAll(/"gap-(?<scale>\d+(?:\.\d+)?)"/gv)].map(
          ({ groups }) => groups?.["scale"] ?? "",
        ),
      ),
    ];

    expect(gapScales).toEqual([...SPACING_SCALE]);
  });
});

describe("1つの文字列の class の数", () => {
  const rule = "project(max-classes-per-string)";

  test("class が9個以上の文字列を、属性・関数の引数・変数の初期値と既定値で止めること", () => {
    const expected: Expected[] = [
      [4, "1つの文字列に class が 9 個あります"],
      [7, "1つの文字列に class が 9 個あります"],
      [15, "1つの文字列に class が 9 個あります"],
      [22, "className の文字列に class が 9 個あります"],
      [26, "1つの文字列に class が 9 個あります"],
      [39, "1つの文字列に class が 9 個あります"],
      [43, "1つの文字列に class が 9 個あります"],
      [47, "1つの文字列に class が 9 個あります"],
      [58, "1つの文字列に class が 9 個あります"],
    ];

    expect(
      diagnosticsOf(
        { file: "invalid/packages/ui/src/primitives/long-classes.tsx", rule },
        expected,
      ),
    ).toEqual(expected);
  });

  test("配列に分けた8個までの文字列と、class でない文字列には診断を出さないこと", () => {
    for (const name of ["split", "default"]) {
      expect(
        ruleIdsOf(
          lintFixture(`valid/packages/ui/src/primitives/${name}-classes.tsx`),
        ),
      ).toEqual([]);
    }
  });
});

describe("管理画面での typography() の直呼び", () => {
  test("span の直呼びには診断を出し、textarea には出さないこと", () => {
    const expected: Expected[] = [[13, "typography() を直呼びせず"]];

    expect(
      diagnosticsOf(
        {
          file: "invalid/apps/admin/src/features/pages/ui/raw-typography.tsx",
          rule: "project(no-raw-typography)",
        },
        expected,
      ),
    ).toEqual(expected);
  });
});
