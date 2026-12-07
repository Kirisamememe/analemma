import { describe, expect, test } from "bun:test";

import {
  collectVariantUsages,
  variantEntries,
  variantName,
} from "../component-usages";
import { collectComponents } from "../components";
import { indexUiModules } from "../ui-modules";

const UI_FILES = [
  {
    path: "packages/ui/src/primitives/button.tsx",
    text: [
      'type Props = { size?: "sm" | "md" | "row"; tone?: "primary" | "quiet" };',
      'export const Button = ({ size = "md", tone }: Props) => null;',
    ].join("\n"),
  },
  {
    path: "packages/ui/src/primitives/index.ts",
    text: 'export { Button } from "./button";\n',
  },
  {
    path: "packages/ui/src/patterns/toolbar.tsx",
    text: [
      'import { Button } from "../primitives/button";',
      'type Props = { size: "sm" | "row" };',
      "export const Toolbar = ({ size }: Props) => <Button size={size} />;",
      'export const Compact = () => <Toolbar size="sm" />;',
    ].join("\n"),
  },
];

const ADMIN_FILES = [
  {
    path: "apps/admin/src/features/images/viewer.tsx",
    text: [
      'import { Button as Action } from "@analemma/ui/primitives";',
      "export const Viewer = ({ wide }: { wide: boolean }) => (",
      "  <>",
      '    <Action size="row" tone="quiet" />',
      '    <Action size={wide ? "md" : "sm"} />',
      "  </>",
      ");",
    ].join("\n"),
  },
  {
    path: "apps/admin/src/features/tags/button.tsx",
    text: 'export const Button = () => null;\nexport const Tags = () => <Button size="row" />;\n',
  },
];

const FILES = [...UI_FILES, ...ADMIN_FILES];
const modules = indexUiModules(FILES);
const components = collectComponents(FILES, modules);

const usagesIn = (path: string): string[] =>
  collectVariantUsages(FILES, { components, modules })
    .filter((usage) => usage.path === path)
    .map(({ name }) => name)
    .toSorted();

describe("props の値の語彙", () => {
  test("部品の名前・props の名前・値を、JSX の書き方で語彙の名前にすること", () => {
    expect(
      variantName({ component: "Button", prop: "size", value: "row" }),
    ).toBe('Button size="row"');
  });

  test("省いたときの値は、語彙にしないこと", () => {
    expect(
      variantEntries(components)
        .map(({ name }) => name)
        .filter((name) => name.startsWith("Button")),
    ).toEqual([
      'Button size="sm"',
      'Button size="row"',
      'Button tone="primary"',
      'Button tone="quiet"',
    ]);
  });
});

describe("ui の部品に渡した props の値を集めること", () => {
  test("re-export と別名の import を通して、文字列と式の中の文字列を集めること", () => {
    expect(usagesIn("apps/admin/src/features/images/viewer.tsx")).toEqual([
      'Button size="md"',
      'Button size="row"',
      'Button size="sm"',
      'Button tone="quiet"',
    ]);
  });

  test("ui の部品と同じ名前の、別のファイルの部品は数えないこと", () => {
    expect(usagesIn("apps/admin/src/features/tags/button.tsx")).toEqual([]);
  });

  test("受け取った値をそのまま渡すときは、ファイルの中の渡せる文字列をすべて使うと見なすこと", () => {
    expect(usagesIn("packages/ui/src/patterns/toolbar.tsx")).toEqual([
      'Button size="row"',
      'Button size="sm"',
      'Toolbar size="sm"',
    ]);
  });
});
