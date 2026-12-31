import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

import { ADMIN_ONLY_CLASSES } from "../config/admin-classes";
import {
  diagnosticsOf,
  type Expected,
  lintFixture,
  lintFixturesBeforeAll,
} from "../fixture-lint";

lintFixturesBeforeAll();

const RESTRICTED = "better-tailwindcss(no-restricted-classes)";
const BOUNDARY = "project(styling-boundary)";

describe("管理画面の画面のコードの class", () => {
  const file = "invalid/apps/admin/src/routes/styled-screen.tsx";

  test("決めた class 以外の class に、条件の枝とテンプレートリテラルの補間の中も含めて、class ごとに診断を出すこと", () => {
    const expected: Expected[] = [
      [5, "画面のコードは"],
      [5, "画面のコードは"],
      [11, "画面のコードは"],
      [12, "画面のコードは"],
    ];

    expect(diagnosticsOf({ file, rule: RESTRICTED }, expected)).toEqual(
      expected,
    );
  });

  test("class の検査が中身を読めない className と、style と、spread に診断を出すこと", () => {
    const expected: Expected[] = [
      [6, "画面のコードの className"],
      [7, "style は ui/ の部品"],
      [8, "JSX の props に spread できるのは"],
      [9, "画面のコードの className"],
      [10, "画面のコードの className"],
    ];

    expect(diagnosticsOf({ file, rule: BOUNDARY }, expected)).toEqual(expected);
  });

  test("部品の story でも、画面のコードと同じく、決めた class 以外の class と、style に診断を出すこと", () => {
    const stories = "invalid/apps/storybook/src/ui/styled.stories.tsx";

    const classes: Expected[] = [
      [3, "画面のコードは"],
      [3, "画面のコードは"],
    ];

    const boundary: Expected[] = [[5, "style は ui/ の部品"]];

    expect(diagnosticsOf({ file: stories, rule: RESTRICTED }, classes)).toEqual(
      classes,
    );
    expect(diagnosticsOf({ file: stories, rule: BOUNDARY }, boundary)).toEqual(
      boundary,
    );
  });

  test("色の見本でも、色ごとの決まり以外(任意の値・文字の役割・面の不透明度)には診断を出すこと", () => {
    const expected: Expected[] = [
      [4, "任意の値"],
      [5, "文字の大きさと太さは"],
      [6, "面の色"],
    ];

    expect(
      diagnosticsOf(
        {
          file: "invalid/packages/ui/src/specimens/color-specimen.tsx",
          rule: RESTRICTED,
        },
        expected,
      ),
    ).toEqual(expected);
  });

  test("feature の ui/ の外では、部品の class に診断を出すこと", () => {
    const expected: Expected[] = [
      [2, "画面のコードは"],
      [2, "画面のコードは"],
      [2, "画面のコードは"],
    ];

    expect(
      diagnosticsOf(
        {
          file: "invalid/apps/admin/src/features/pages/page-screen.tsx",
          rule: RESTRICTED,
        },
        expected,
      ),
    ).toEqual(expected);
  });

  test("components の部品の ui/ の外では、部品の class に診断を出すこと", () => {
    const expected: Expected[] = [
      [2, "画面のコードは"],
      [2, "画面のコードは"],
      [2, "画面のコードは"],
    ];

    expect(
      diagnosticsOf(
        {
          file: "invalid/apps/admin/src/components/images/styled-section.tsx",
          rule: RESTRICTED,
        },
        expected,
      ),
    ).toEqual(expected);
  });

  test.each([
    "invalid/apps/admin/src/features/pages/screen-classes.tsx",
    "invalid/apps/admin/src/components/images/screen-classes.tsx",
  ])(
    "%s のように、features と components の ui/ の外では、class と style に1件ずつ診断を出すこと",
    (fixture) => {
      const outside = "features と components の ui/ の外では";

      const expected: Expected[] = [
        [3, outside],
        [4, outside],
        [5, outside],
        [6, outside],
        [7, outside],
        [8, "style は ui/ の部品"],
        [9, outside],
      ];

      expect(
        diagnosticsOf({ file: fixture, rule: BOUNDARY }, expected),
      ).toEqual(expected);
    },
  );

  test("feature の直下でない ui/ では、class に診断を出すこと", () => {
    const expected: Expected[] = [
      [2, "features と components の ui/ の外では"],
    ];

    expect(
      diagnosticsOf(
        {
          file: "invalid/apps/admin/src/features/pages/rows/ui/nested-row.tsx",
          rule: BOUNDARY,
        },
        expected,
      ),
    ).toEqual(expected);
  });

  test("feature の ui/ の外でも、class と style を書かなければ診断を出さないこと", () => {
    expect(
      diagnosticsOf(
        {
          file: "valid/apps/admin/src/features/dependencies/dependencies.tsx",
          rule: BOUNDARY,
        },
        [],
      ),
    ).toEqual([]);
  });

  test("管理画面の ui/ では、variant の付かない sr-only に診断を出すこと", () => {
    const expected: Expected[] = [[4, "読み上げにだけ渡す中身は"]];

    expect(
      diagnosticsOf(
        {
          file: "invalid/apps/admin/src/features/pages/ui/hidden-label.tsx",
          rule: RESTRICTED,
        },
        expected,
      ),
    ).toEqual(expected);
  });

  test("管理画面の ui/ では、style に書いた CSS 変数でないキーと、その場に書かないオブジェクトに診断を出すこと", () => {
    const expected: Expected[] = [
      [6, "style に書けるのは"],
      [7, "style には、その場に"],
    ];

    expect(
      diagnosticsOf(
        {
          file: "invalid/apps/admin/src/features/pages/ui/styled-row.tsx",
          rule: BOUNDARY,
        },
        expected,
      ),
    ).toEqual(expected);
  });

  test("components の部品の ui/ では、部品の class に診断を出さないこと", () => {
    expect(
      lintFixture("valid/apps/admin/src/components/images/ui/image-frame.tsx")
        .diagnostics,
    ).toEqual([]);
  });
});

describe("管理画面の縦の並べ方", () => {
  test("ui/ では、素の flex-col と、hover: などの付いた flex-col に診断を出し、ブレークポイントだけを付けた flex-col(@sm:flex-col)には出さないこと", () => {
    const expected: Expected[] = [
      [3, "縦に並べるときは"],
      [5, "縦に並べるときは"],
    ];

    expect(
      diagnosticsOf(
        {
          file: "invalid/apps/admin/src/features/pages/ui/flex-column.tsx",
          rule: RESTRICTED,
        },
        expected,
      ),
    ).toEqual(expected);
  });

  test("ui/ では、素の flex と、hover: などの付いた flex に診断を出し、inline-flex と、ブレークポイントだけを付けた flex(sm:flex)には出さないこと", () => {
    const expected: Expected[] = [
      [3, "横に並べるときは"],
      [7, "横に並べるときは"],
    ];

    expect(
      diagnosticsOf(
        {
          file: "invalid/apps/admin/src/features/pages/ui/flex-row.tsx",
          rule: RESTRICTED,
        },
        expected,
      ),
    ).toEqual(expected);
  });

  test("ui/ では、variant の有無にかかわらず min-w-0 に診断を出すこと", () => {
    const expected: Expected[] = [
      [2, "min-w-0 は VStack"],
      [3, "min-w-0 は VStack"],
    ];

    expect(
      diagnosticsOf(
        {
          file: "invalid/apps/admin/src/features/pages/ui/min-width-zero.tsx",
          rule: RESTRICTED,
        },
        expected,
      ),
    ).toEqual(expected);
  });

  test("管理画面の ui/ では max-*・@max-*・名前付き container query・@container 定義を止め、max-w-full や無名 @sm/@md は許すこと", () => {
    const expected: Expected[] = [
      [3, "@container の定義は"],
      [4, "@container の定義は"],
      [5, "レスポンシブはモバイルファースト"],
      [6, "レスポンシブはモバイルファースト"],
      [7, "名前付きの container query"],
    ];

    expect(
      diagnosticsOf(
        {
          file: "invalid/apps/admin/src/features/pages/ui/responsive-queries.tsx",
          rule: RESTRICTED,
        },
        expected,
      ),
    ).toEqual(expected);
  });

  test("packages/ui では container query・viewport breakpoint・@container・max-*・管理画面固有 class を止めること", () => {
    const expected: Expected[] = [
      [3, "@container の定義は"],
      [4, "container query(@sm:・@md:)は管理画面側の責務"],
      [5, "レスポンシブはモバイルファースト"],
      [6, "packages/ui の部品は viewport のブレークポイント"],
      [7, "管理画面固有の utility・animation は packages/ui"],
      [8, "管理画面固有の utility・animation は packages/ui"],
    ];

    expect(
      diagnosticsOf(
        {
          file: "invalid/packages/ui/src/layout/responsive-queries.tsx",
          rule: RESTRICTED,
        },
        expected,
      ),
    ).toEqual(expected);
  });

  test("管理画面固有 CSS の utility と aspect 変数はすべて ADMIN_ONLY_CLASSES に含まれること", () => {
    const adminAppDir = join(import.meta.dir, "../../../apps/admin/src/app");

    const css = ["app.css", "animation.css"]
      .map((name) => readFileSync(join(adminAppDir, name), "utf8"))
      .join("\n");

    const utilities = [
      ...css.matchAll(/^@utility (?<name>[a-z0-9\-]+)/gmv),
    ].map(({ groups }) => groups?.["name"] ?? "");

    const aspects = [
      ...css.matchAll(/^\s*--aspect-(?<name>[a-z0-9\-]+):/gmv),
    ].map(({ groups }) => `aspect-${groups?.["name"] ?? ""}`);

    expect([...utilities, ...aspects].toSorted()).toEqual(
      [...ADMIN_ONLY_CLASSES].toSorted(),
    );
  });
});
