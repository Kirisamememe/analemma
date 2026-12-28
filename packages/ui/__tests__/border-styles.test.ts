import { expect, test } from "bun:test";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { AtRule, Rule, parse, type ChildNode } from "postcss";

const UI_ROOT = fileURLToPath(new URL("..", import.meta.url));
const THEME = "src/theme.css";
const ANIMATION = "src/animation.css";

const OUTLINE_UTILITIES = new Set([
  "focus-ring",
  "focus-ring-inset",
  "focus-ring-current",
]);

/** 1辺の縁の描き方。 */
type EdgeSide = {
  /** 線にする影。 */
  readonly shadow: string;
  /** forced-colors で線を引く辺。 */
  readonly border: string;
};

const EDGE_SIDES: Readonly<Record<string, EdgeSide>> = {
  "edge-t": {
    shadow: "0 -1px var(--edge-side-color)",
    border: "border-top-width",
  },
  "edge-b": {
    shadow: "0 1px var(--edge-side-color)",
    border: "border-bottom-width",
  },
  "edge-l": {
    shadow: "-1px 0 var(--edge-side-color)",
    border: "border-left-width",
  },
  "edge-r": {
    shadow: "1px 0 var(--edge-side-color)",
    border: "border-right-width",
  },
};

const EDGE_OUTER =
  "1px solid light-dark( color-mix(in oklab, var(--color-fg) 10%, transparent), color-mix(in oklab, var(--color-fg) 14%, transparent) )";

const BORDER_CHANGED =
  "light-dark( color-mix(in oklab, var(--palette-green-800) 70%, var(--palette-green-400)), color-mix(in oklab, var(--palette-green-400) 60%, transparent) )";

const utilityOf = (node: ChildNode): string | undefined => {
  const parent = node.parent;

  if (!(parent instanceof AtRule)) return undefined;

  return parent.name === "utility" ? parent.params : utilityOf(parent);
};

const isInFocusRingKeyframes = (node: ChildNode): boolean => {
  const parent = node.parent;

  if (parent instanceof AtRule && parent.name === "keyframes") {
    return parent.params === "focus-ring-open";
  }

  return parent instanceof Rule && isInFocusRingKeyframes(parent);
};

const violations = (source: string, file: string): string[] => {
  const invalid: string[] = [];
  const root = parse(source);

  root.walkDecls(/^(?:border|outline|box-shadow)(?:-|$)/iv, (decl) => {
    if (/(?:-radius|-collapse|-spacing)$/iv.test(decl.prop)) return;

    if (
      file === ANIMATION &&
      /^outline-(?:color|offset)$/v.test(decl.prop) &&
      isInFocusRingKeyframes(decl)
    ) {
      return;
    }

    if (file === THEME) {
      const owner = utilityOf(decl);

      if (
        decl.prop.startsWith("outline") &&
        owner !== undefined &&
        OUTLINE_UTILITIES.has(owner)
      ) {
        return;
      }

      const rule = decl.parent;

      if (
        owner !== undefined &&
        rule instanceof AtRule &&
        rule.name === "utility" &&
        owner === "edge-outer" &&
        decl.prop === "outline" &&
        decl.value.replaceAll(/\s+/gv, " ") === EDGE_OUTER
      ) {
        return;
      }

      if (
        owner === "border-changed" &&
        rule instanceof AtRule &&
        rule.name === "utility" &&
        decl.prop === "border-color" &&
        decl.value.replaceAll(/\s+/gv, " ") === BORDER_CHANGED
      ) {
        return;
      }

      if (
        owner === "edge-none" &&
        rule instanceof AtRule &&
        rule.name === "media" &&
        rule.params === "(forced-colors: active)" &&
        decl.prop === "border-width" &&
        decl.value === "0"
      ) {
        return;
      }

      const side = EDGE_SIDES[owner ?? ""];

      if (
        decl.prop === "box-shadow" &&
        rule instanceof AtRule &&
        rule.name === "utility" &&
        decl.value === (owner === "edge-none" ? "none" : side?.shadow)
      ) {
        return;
      }

      if (
        side !== undefined &&
        rule instanceof AtRule &&
        rule.name === "media" &&
        rule.params === "(forced-colors: active)" &&
        ((decl.prop === "border" && decl.value === "0 solid") ||
          (decl.prop === side.border && decl.value === "1px"))
      ) {
        return;
      }

      if (owner === "drop-target" && rule instanceof AtRule) {
        if (
          rule.name === "utility" &&
          ((decl.prop === "outline" &&
            decl.value === "4px solid var(--color-info)") ||
            (decl.prop === "outline-offset" && decl.value === "-4px"))
        ) {
          return;
        }

        if (
          rule.name === "media" &&
          rule.params === "(forced-colors: active)" &&
          decl.prop === "outline-color" &&
          decl.value === "Highlight"
        ) {
          return;
        }
      }

      if (
        decl.prop === "border-color" &&
        decl.value === "var(--color-line)" &&
        rule instanceof Rule &&
        rule.selectors.join(",") === "*,::before,::after" &&
        rule.parent instanceof AtRule &&
        rule.parent.name === "layer" &&
        rule.parent.params === "base"
      ) {
        return;
      }
    }

    invalid.push(`${file}:${decl.source?.start?.line} ${decl.prop}`);
  });
  root.walkAtRules("apply", (rule) => {
    for (const token of rule.params.split(/\s+/v)) {
      if (
        /(?:^|:)!?(?:border(?!-spacing|-separate|-collapse)|divide|drop-target|-?outline(?!-hidden))(?:-|!|$)/v.test(
          token,
        )
      ) {
        invalid.push(`${file}:${rule.source?.start?.line} @apply ${token}`);
      }
    }
  });

  return invalid;
};

test("デザインシステムの CSS で枠を個別に描かず、共通の色と用途に限る", async () => {
  const invalid: string[] = [];

  for await (const file of new Bun.Glob("src/**/*.css").scan({
    cwd: UI_ROOT,
  })) {
    invalid.push(
      ...violations(await readFile(`${UI_ROOT}/${file}`, "utf8"), file),
    );
  }

  expect(invalid).toEqual([]);
});

test("新しい utility や @apply に書いた装飾の線も検出する", () => {
  expect(
    violations(
      "@utility card { border-inline-start: thin solid black; border-radius: 1rem; @apply md:divide-y; }",
      THEME,
    ),
  ).toEqual([
    `${THEME}:1 border-inline-start`,
    `${THEME}:1 @apply md:divide-y`,
  ]);
});

test("ドロップ先に装飾の border や別の輪郭を足すと検出する", () => {
  expect(
    violations(
      "@utility drop-target { border: 1px solid; outline-color: Highlight; }",
      THEME,
    ),
  ).toEqual([`${THEME}:1 border`, `${THEME}:1 outline-color`]);
});

test("focus の ring の動きに太さを足したり、ほかの動きで輪郭を描いたりすると検出する", () => {
  expect(
    violations(
      "@keyframes focus-ring-open { from { outline-offset: -6px; outline-width: 4px; } } @keyframes pulse { 50% { outline-color: red; } }",
      ANIMATION,
    ),
  ).toEqual([`${ANIMATION}:1 outline-width`, `${ANIMATION}:1 outline-color`]);
});

test("縁の utility に、決めた色と幅のほかの線を足すと検出する", () => {
  expect(
    violations(
      "@utility edge-outer { outline: 2px solid var(--color-line); } @utility edge-b { border-bottom-width: 1px; @media (forced-colors: active) { border: 0 solid; border-bottom-width: 1px; border-top-width: 1px; } }",
      THEME,
    ),
  ).toEqual([
    `${THEME}:1 outline`,
    `${THEME}:1 border-bottom-width`,
    `${THEME}:1 border-top-width`,
  ]);
});

test("変えた欄の枠の utility に、決めた色のほかの枠を足すと検出する", () => {
  expect(
    violations(
      "@utility border-changed { border-color: var(--color-success); border-width: 2px; }",
      THEME,
    ),
  ).toEqual([`${THEME}:1 border-color`, `${THEME}:1 border-width`]);
});

test("1辺の縁の影の向き・太さ・色を変えたり、縁のほかで影を描いたりすると検出する", () => {
  expect(
    violations(
      "@utility edge-t { box-shadow: 0 1px var(--edge-side-color); } @utility edge-l { box-shadow: -2px 0 var(--edge-side-color); } @utility edge-r { box-shadow: 1px 0 var(--color-line); } @utility card { box-shadow: 0 1px var(--edge-side-color); }",
      THEME,
    ),
  ).toEqual([
    `${THEME}:1 box-shadow`,
    `${THEME}:1 box-shadow`,
    `${THEME}:1 box-shadow`,
    `${THEME}:1 box-shadow`,
  ]);
});
