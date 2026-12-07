import { describe, expect, test } from "bun:test";

import { indexUiModules, resolveExport, resolveUiImport } from "../ui-modules";

const modules = indexUiModules([
  {
    path: "packages/ui/src/layout/index.ts",
    text: 'export { VStack } from "./v-stack";\nexport { Grid as Table } from "./grid";\n',
  },
  {
    path: "packages/ui/src/layout/v-stack.tsx",
    text: "export const VStack = () => null;\n",
  },
  {
    path: "packages/ui/src/layout/grid.tsx",
    text: "export const Grid = () => null;\n",
  },
  {
    path: "packages/ui/src/patterns/index.ts",
    text: 'export * from "./empty";\nexport * from "./header";\n',
  },
  {
    path: "packages/ui/src/patterns/empty.ts",
    text: "export type Empty = never;\n",
  },
  {
    path: "packages/ui/src/patterns/header.tsx",
    text: "export const PageHeader = () => null;\n",
  },
  {
    path: "apps/admin/src/main.tsx",
    text: "export const App = () => null;\n",
  },
]);

describe("import の行き先", () => {
  test("ui の package の名前と相対パスを、拡張子と index を補ってファイルにすること", () => {
    expect(
      resolveUiImport(modules, {
        from: "apps/admin/src/main.tsx",
        source: "@analemma/ui/layout",
      }),
    ).toBe("packages/ui/src/layout/index.ts");
    expect(
      resolveUiImport(modules, {
        from: "packages/ui/src/layout/index.ts",
        source: "./grid",
      }),
    ).toBe("packages/ui/src/layout/grid.tsx");
  });

  test("ui の package の外のファイルとパッケージは、行き先にしないこと", () => {
    expect(
      resolveUiImport(modules, {
        from: "apps/admin/src/routes/root.tsx",
        source: "../main",
      }),
    ).toBeUndefined();
    expect(
      resolveUiImport(modules, {
        from: "apps/admin/src/main.tsx",
        source: "react",
      }),
    ).toBeUndefined();
  });
});

describe("re-export をたどること", () => {
  test("名前を挙げた re-export を、別名も含めて定義した所までたどること", () => {
    expect(
      resolveExport(modules, {
        path: "packages/ui/src/layout/index.ts",
        name: "VStack",
      }),
    ).toEqual({ path: "packages/ui/src/layout/v-stack.tsx", name: "VStack" });
    expect(
      resolveExport(modules, {
        path: "packages/ui/src/layout/index.ts",
        name: "Table",
      }),
    ).toEqual({ path: "packages/ui/src/layout/grid.tsx", name: "Grid" });
  });

  test("`export *` は、その名前を定義したファイルまでたどること", () => {
    expect(
      resolveExport(modules, {
        path: "packages/ui/src/patterns/index.ts",
        name: "PageHeader",
      }),
    ).toEqual({
      path: "packages/ui/src/patterns/header.tsx",
      name: "PageHeader",
    });
  });

  test("どこにも無い名前は、たどれないこと", () => {
    expect(
      resolveExport(modules, {
        path: "packages/ui/src/patterns/index.ts",
        name: "Missing",
      }),
    ).toBeUndefined();
  });
});
