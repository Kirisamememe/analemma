import { describe, expect, test } from "bun:test";

import { lintFixture, lintFixturesBeforeAll } from "../fixture-lint";

lintFixturesBeforeAll();

test.each([
  {
    label:
      "React から名前や別名で import した effect と、default import した React から呼ぶ effect",
    file: "admin/src/raw-effects.ts",
    lines: [10, 11, 12, 13, 19],
  },
  {
    label: "一覧にある hook の中の、入れ子の関数にある effect",
    file: "admin/src/nested-effect.ts",
    lines: [8],
  },
  {
    label: ".storybook で namespace import から呼ぶ effect",
    file: "storybook/.storybook/story-hook.ts",
    lines: [5],
  },
])("$label に診断を出すこと", ({ file, lines }) => {
  const { diagnostics } = lintFixture(`invalid/apps/${file}`);

  expect<readonly number[]>(
    diagnostics
      .filter(({ code }) => code === "project(no-effect-outside-allowed-hook)")
      .map(({ line }) => line)
      .toSorted((left, right) => left - right),
  ).toEqual(lines);
});

describe("React の import", () => {
  test.each([
    {
      label: "hook でも context でもない .ts",
      file: "plain-logic.ts",
      count: 1,
    },
    {
      label: "名前が use- で始まり、関数を2つ export するファイル",
      file: "use-two-hooks.ts",
      count: 1,
    },
    {
      label:
        "名前が use- で始まり、use で始まらない関数をそのまま export するファイル",
      file: "use-misnamed.ts",
      count: 1,
    },
    {
      label:
        "名前が use- で始まり、use で始まる関数を use で始まらない別名で export するファイル",
      file: "use-renamed.ts",
      count: 1,
    },
    {
      label:
        "名前が use- で始まり、自前の hook を export し、React の関数も re-export するファイル",
      file: "use-reexport.ts",
      count: 2,
    },
    {
      label:
        "名前が -context.ts で終わり、context と hook を export するファイル",
      file: "open-context.ts",
      count: 1,
    },
    {
      label: "名前が -context.ts で終わり、型だけを export するファイル",
      file: "formatter-context.ts",
      count: 1,
    },
  ])(
    "$label の、React の値の import と re-export に診断を出すこと",
    ({ count, file }) => {
      const { diagnostics } = lintFixture(
        `invalid/apps/admin/src/react-imports/${file}`,
      );

      expect(
        diagnostics.filter(({ code }) => code === "project(no-react-in-logic)"),
      ).toHaveLength(count);
    },
  );
});

const multipleComponentsIn = (file: string): number =>
  lintFixture(file).diagnostics.filter(
    ({ code }) => code === "react(no-multi-comp)",
  ).length;

describe("1ファイルに component を1つ", () => {
  test.each([
    "packages/ui/src/primitives/overlays",
    "apps/admin/src/features/pages",
  ])(
    "%s の .tsx に、export しない補助の component があれば診断を出すこと",
    (folder) => {
      expect(multipleComponentsIn(`invalid/${folder}/two-components.tsx`)).toBe(
        1,
      );
    },
  );

  test.each([
    "invalid/apps/admin/src/testing/two-wrappers.tsx",
    "invalid/apps/storybook/src/ui/patterns/two-components.stories.tsx",
    "valid/packages/ui/src/patterns/__tests__/one-component.test.tsx",
    "valid/packages/ui/src/patterns/one-component.tsx",
  ])("%s には診断を出さないこと", (file) => {
    expect(multipleComponentsIn(file)).toBe(0);
  });
});

test("React の書き方をそろえるルールが、違反する書き方ごとに診断を出すこと", () => {
  const { diagnostics } = lintFixture(
    "invalid/packages/ui/src/patterns/strict-react.tsx",
  );

  const codes = new Set(diagnostics.map(({ code }) => code));

  expect(
    [
      "function-component-definition",
      "jsx-boolean-value",
      "jsx-curly-brace-presence",
      "jsx-fragments",
      "jsx-max-depth",
      "jsx-no-literals",
      "no-clone-element",
      "no-react-children",
      "no-unknown-property",
      "prefer-function-component",
      "self-closing-comp",
    ].filter((rule) => !codes.has(`react(${rule})`)),
  ).toEqual([]);
});

const literalsIn = (file: string): readonly number[] =>
  lintFixture(file)
    .diagnostics.filter(({ code }) => code === "react(jsx-no-literals)")
    .map(({ line }) => line);

test("文言を受け取る属性に直接書いた文言を止め、class や空の alt は止めないこと", () => {
  expect(
    literalsIn("invalid/packages/ui/src/patterns/strict-react.tsx"),
  ).toEqual([31, 32]);
  expect(
    literalsIn("valid/packages/ui/src/patterns/one-component.tsx"),
  ).toEqual([]);
});

test("ボタンや欄の名前を受ける props に直接書いた文言を止めること", () => {
  expect(
    literalsIn("invalid/apps/admin/src/routes/literal-labels.tsx"),
  ).toEqual([
    11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27,
  ]);
});

const tooDeepIn = (file: string): number =>
  lintFixture(`invalid/${file}`).diagnostics.filter(
    ({ code }) => code === "react(jsx-max-depth)",
  ).length;

test("JSX の深さは、部品を組むだけの場所では4段、feature の ui では5段、共通の ui では6段までにすること", () => {
  expect(tooDeepIn("apps/admin/src/features/depth/five-deep.tsx")).toBe(1);
  expect(tooDeepIn("apps/admin/src/features/depth/ui/five-deep.tsx")).toBe(0);
  expect(tooDeepIn("apps/admin/src/features/depth/ui/six-deep.tsx")).toBe(1);
  expect(tooDeepIn("packages/ui/src/layout/six-deep.tsx")).toBe(0);
});

test("components の部品でも、JSX の深さは、ui の外では4段、ui では5段までにすること", () => {
  expect(tooDeepIn("apps/admin/src/components/depth/five-deep.tsx")).toBe(1);
  expect(tooDeepIn("apps/admin/src/components/depth/ui/five-deep.tsx")).toBe(0);
  expect(tooDeepIn("apps/admin/src/components/depth/ui/six-deep.tsx")).toBe(1);
});

const COMPLEX = "JSX の中の出し分けの条件に";
const NESTED = "JSX の中で、出し分けを入れ子に";
const LONG = "JSX の中の関数に";

const logicIn = (file: string): readonly (readonly [number, string])[] =>
  lintFixture(file)
    .diagnostics.filter(({ code }) => code === "project(no-jsx-logic)")
    .map(
      ({ line, message }) =>
        [
          line,
          [COMPLEX, NESTED, LONG].find((start) => message.startsWith(start)) ??
            message,
        ] as const,
    )
    .toSorted(([left], [right]) => left - right);

describe("JSX の中のロジック", () => {
  test("演算子が2つ以上の条件に、JSX を出す出し分けでも、文字列を出す出し分けでも、三項でも診断を出すこと", () => {
    expect(
      logicIn("invalid/apps/admin/src/routes/logic-in-jsx.tsx").slice(0, 3),
    ).toEqual([
      [15, COMPLEX],
      [16, COMPLEX],
      [17, COMPLEX],
    ]);
  });

  test("出し分けの入れ子に、内側が JSX でも文字列でも診断を出すこと", () => {
    expect(
      logicIn("invalid/apps/admin/src/routes/logic-in-jsx.tsx").slice(3, 7),
    ).toEqual([
      [18, NESTED],
      [19, NESTED],
      [20, NESTED],
      [21, NESTED],
    ]);
  });

  test("文が3つ以上の関数に、if の中の文も数えて診断を出し、spread に書いた込み入った条件にも診断を出すこと", () => {
    expect(
      logicIn("invalid/apps/admin/src/routes/logic-in-jsx.tsx").slice(7),
    ).toEqual([
      [24, LONG],
      [34, LONG],
      [43, COMPLEX],
    ]);
  });

  test("演算子1つの条件(算術の演算子は数えない)・名前を付けた値・2文までの関数は止めないこと", () => {
    expect(logicIn("valid/apps/admin/src/routes/plain-jsx.tsx")).toEqual([]);
  });
});

const redundantRolesIn = (file: string): number =>
  lintFixture(file).diagnostics.filter(
    ({ code }) => code === "jsx-a11y(no-redundant-roles)",
  ).length;

describe("要素が元から持つ role", () => {
  test('ol に書いた role="list" に診断を出すこと', () => {
    expect(
      redundantRolesIn("invalid/packages/ui/src/layout/redundant-role.tsx"),
    ).toBe(1);
  });

  test('ul に書いた role="list" には診断を出さないこと', () => {
    expect(
      redundantRolesIn("valid/packages/ui/src/layout/plain-list.tsx"),
    ).toBe(0);
  });
});

const autoFocusIn = (file: string): number =>
  lintFixture(file).diagnostics.filter(
    ({ code }) => code === "jsx-a11y(no-autofocus)",
  ).length;

describe("autoFocus", () => {
  test("DOM の要素に書くと診断を出すこと", () => {
    expect(
      autoFocusIn("invalid/packages/ui/src/layout/dom-auto-focus.tsx"),
    ).toBe(1);
  });

  test("部品に渡すときは診断を出さないこと", () => {
    expect(
      autoFocusIn("valid/packages/ui/src/primitives/component-auto-focus.tsx"),
    ).toBe(0);
  });
});

const propsTypeNameIn = (file: string): number =>
  lintFixture(file).diagnostics.filter(
    ({ code }) => code === "project(props-type-name)",
  ).length;

describe("コンポーネントの props 型名", () => {
  test("export しない props 型に prefix を付けると診断を出すこと", () => {
    expect(
      propsTypeNameIn("invalid/apps/admin/src/routes/prefixed-props.tsx"),
    ).toBe(1);
  });

  test("export する props 型を Props にすると診断を出すこと", () => {
    expect(
      propsTypeNameIn("invalid/apps/admin/src/routes/exported-plain-props.tsx"),
    ).toBe(1);
  });

  test("非 export の Props には診断を出さないこと", () => {
    expect(propsTypeNameIn("valid/apps/admin/src/routes/plain-jsx.tsx")).toBe(
      0,
    );
  });
});

const nativeOutsideUiIn = (file: string): number =>
  lintFixture(file).diagnostics.filter(
    ({ code }) => code === "project(no-native-element-outside-ui)",
  ).length;

describe("ui/ の外でのネイティブ HTML タグ禁止", () => {
  test("ui/ の外で div や span を書くと診断を出すこと", () => {
    expect(
      nativeOutsideUiIn(
        "invalid/apps/admin/src/features/pages/native-outside-ui.tsx",
      ),
    ).toBe(2);
  });

  test("ui/ の中ではネイティブ HTML タグに診断を出さないこと", () => {
    expect(
      nativeOutsideUiIn(
        "valid/apps/admin/src/components/images/ui/image-frame.tsx",
      ),
    ).toBe(0);
  });
});

const singleChildStackIn = (file: string): number =>
  lintFixture(file).diagnostics.filter(
    ({ code }) => code === "project(require-multiple-children)",
  ).length;

describe("単一子の VStack・HStack・Grid・ZStack と grid の class の禁止", () => {
  test("静的な子が1つだけの部品と、子が無いか1つだけの grid の class に診断を出すこと", () => {
    expect(
      singleChildStackIn(
        "invalid/apps/admin/src/features/pages/single-child-stack.tsx",
      ),
    ).toBe(4);
    expect(
      singleChildStackIn(
        "invalid/apps/admin/src/features/pages/ui/single-child-grid.tsx",
      ),
    ).toBe(3);
  });

  test("複数の子や動的な式を持つ部品と grid の class には診断を出さないこと", () => {
    expect(
      singleChildStackIn("valid/apps/admin/src/routes/multi-child-stack.tsx"),
    ).toBe(0);
    expect(
      singleChildStackIn(
        "valid/apps/admin/src/features/pages/ui/multi-child-grid.tsx",
      ),
    ).toBe(0);
  });
});

const hardcodedHrefLinesIn = (file: string): readonly number[] =>
  lintFixture(file)
    .diagnostics.filter(({ code }) => code === "project(no-hardcoded-href)")
    .map(({ line }) => line)
    .toSorted((left, right) => left - right);

describe("管理画面の href パス直書き禁止", () => {
  test("文字列リテラルやテンプレートリテラルで / から始まる href に診断を出すこと", () => {
    expect(
      hardcodedHrefLinesIn("invalid/apps/admin/src/routes/hardcoded-href.tsx"),
    ).toEqual([15, 16, 17]);
  });

  test("変数や外部 URL・フラグメントの href には診断を出さないこと", () => {
    expect(
      hardcodedHrefLinesIn("valid/apps/admin/src/routes/route-href.tsx"),
    ).toEqual([]);
  });
});
