import { describe, expect, test } from "bun:test";

import {
  findChangedRows,
  findNarrowEntries,
  formatRows,
  placeOf,
  type VocabularyRow,
} from "../report";

describe("使う所の単位", () => {
  test("管理画面の features・components・routes は、その下のフォルダを単位にすること", () => {
    expect(placeOf("apps/admin/src/features/images/detail/viewer.tsx")).toBe(
      "features/images",
    );
    expect(placeOf("apps/admin/src/components/shell/nav.tsx")).toBe(
      "components/shell",
    );
    expect(placeOf("apps/admin/src/routes/page-modules/edit.tsx")).toBe(
      "routes/page-modules",
    );
  });

  test("管理画面の src の直下のファイルとフォルダは、その名前を単位にすること", () => {
    expect(placeOf("apps/admin/src/main.tsx")).toBe("main");
    expect(placeOf("apps/admin/src/platform/router.ts")).toBe("platform");
    expect(placeOf("apps/admin/src/routes/root.tsx")).toBe("routes");
  });

  test("ui の package のファイルと CSS は、1つの単位にまとめること", () => {
    expect(placeOf("packages/ui/src/primitives/button.tsx")).toBe(
      "packages/ui",
    );
    expect(placeOf("packages/ui/src/app.css")).toBe("packages/ui");
  });
});

describe("使う所が狭い語彙を選ぶこと", () => {
  const entries = [
    { kind: "variant", name: 'Button size="sm"' },
    { kind: "variant", name: 'Button size="row"' },
    { kind: "utility", name: "h-control" },
    { kind: "token", name: "--color-surface" },
    { kind: "token", name: "--color-unused" },
  ] as const;

  const rows = findNarrowEntries(entries, [
    {
      kind: "variant",
      name: 'Button size="sm"',
      path: "apps/admin/src/features/images/a.tsx",
    },
    {
      kind: "variant",
      name: 'Button size="sm"',
      path: "apps/admin/src/features/images/b.tsx",
    },
    {
      kind: "variant",
      name: 'Button size="row"',
      path: "apps/admin/src/features/images/a.tsx",
    },
    {
      kind: "variant",
      name: 'Button size="row"',
      path: "apps/admin/src/features/tags/list.tsx",
    },
    {
      kind: "utility",
      name: "h-control",
      path: "packages/ui/src/primitives/button.tsx",
    },
    {
      kind: "token",
      name: "--color-surface",
      path: "apps/admin/src/features/images/a.tsx",
    },
    {
      kind: "token",
      name: "--color-surface",
      path: "packages/ui/src/primitives/card.tsx",
    },
  ]);

  test("同じ単位の中の複数のファイルで使う語彙は、1か所として選ぶこと", () => {
    expect(rows).toContainEqual({
      kind: "variant",
      name: 'Button size="sm"',
      places: ["features/images"],
    });
  });

  test("どこでも使わない語彙を選ぶこと", () => {
    expect(rows).toContainEqual({
      kind: "token",
      name: "--color-unused",
      places: [],
    });
  });

  test("2か所以上で使う語彙と、ui の package の中だけで使う語彙は選ばないこと", () => {
    expect(rows.map(({ name }) => name)).toEqual([
      "--color-unused",
      'Button size="sm"',
    ]);
  });
});

const row = (name: string, places: readonly string[]): VocabularyRow => ({
  kind: "variant",
  name,
  places,
});

describe("変更で増えた行を選ぶこと", () => {
  test("新しく足した行と、使う所が変わった行を選び、変わらない行は選ばないこと", () => {
    expect(
      findChangedRows(
        [row("A", []), row("B", ["features/images"])],
        [
          row("A", []),
          row("B", ["features/tags"]),
          row("C", ["features/images"]),
        ],
      ),
    ).toEqual([row("B", ["features/tags"]), row("C", ["features/images"])]);
  });
});

describe("表にすること", () => {
  test("種類・語彙・使う所の列で書き、使う所が無い行はそう書くこと", () => {
    expect(
      formatRows([
        { kind: "variant", name: 'Button size="sm"', places: ["features/a"] },
        { kind: "token", name: "--color-unused", places: [] },
      ]),
    ).toBe(
      [
        "| 種類 | 語彙 | 使う所 |",
        "| --- | --- | --- |",
        '| props の値 | `Button size="sm"` | `features/a` |',
        "| token | `--color-unused` | どこにも無い |",
      ].join("\n"),
    );
  });
});
