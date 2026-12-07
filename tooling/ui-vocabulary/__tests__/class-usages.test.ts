import { describe, expect, test } from "bun:test";
import { join } from "node:path";

import { collectClassVocabulary } from "../class-usages";

const ROOT = join(import.meta.dirname, "../../..");

const CSS = [
  '@import "tailwindcss";',
  "@theme static {",
  "  --*: initial;",
  "  --spacing: 0.25rem;",
  "  --breakpoint-md: 48rem;",
  "  --container-sm: 24rem;",
  "  --color-ink: oklch(0.2 0 0);",
  "  --color-text: var(--color-ink);",
  "  --color-canvas: oklch(1 0 0);",
  "  --color-unused: oklch(0.5 0 0);",
  "}",
  "@layer base {",
  "  body { background-color: var(--color-canvas); }",
  "}",
  "@utility h-control {",
  "  height: --spacing(9);",
  "}",
  "@utility tile-* {",
  "  inline-size: --value(--container-*);",
  "}",
].join("\n");

const vocabulary = await collectClassVocabulary(
  {
    css: CSS,
    files: [
      {
        path: "apps/admin/src/features/images/viewer.tsx",
        text: 'export const a = "text-text md:h-control";\n',
      },
      {
        path: "apps/admin/src/features/tags/list.tsx",
        text: 'export const b = `@min-sm:tile-sm`;\nexport const c = "var(--color-ink)";\n',
      },
    ],
  },
  ROOT,
);

const usedIn = (path: string): string[] =>
  vocabulary.usages
    .filter((usage) => usage.path === path)
    .map(({ kind, name }) => `${kind} ${name}`)
    .toSorted();

describe("ui の CSS の語彙", () => {
  test("`@utility` で足した utility と、theme の token を語彙にすること", () => {
    expect(
      vocabulary.entries.map(({ kind, name }) => `${kind} ${name}`).toSorted(),
    ).toEqual([
      "token --breakpoint-md",
      "token --color-canvas",
      "token --color-ink",
      "token --color-text",
      "token --color-unused",
      "token --container-sm",
      "token --spacing",
      "utility h-control",
      "utility tile-*",
    ]);
  });
});

describe("utility と token を使った所を集めること", () => {
  test("class の CSS が読む token と、その token が参照する token と、variant の breakpoint を集めること", () => {
    expect(usedIn("apps/admin/src/features/images/viewer.tsx")).toEqual([
      "token --breakpoint-md",
      "token --color-ink",
      "token --color-text",
      "token --spacing",
      "utility h-control",
    ]);
  });

  test("値を取る utility と、container query の variant と、文字列の中の `var()` を集めること", () => {
    expect(usedIn("apps/admin/src/features/tags/list.tsx")).toEqual([
      "token --color-ink",
      "token --container-sm",
      "utility tile-*",
    ]);
  });

  test("class を使わずに CSS が読む token は、ui の CSS で使うと見なすこと", () => {
    expect(usedIn("packages/ui/src/app.css")).toEqual(["token --color-canvas"]);
  });
});
