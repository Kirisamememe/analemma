import { getDefaultSelectors } from "eslint-plugin-better-tailwindcss/api/defaults";
import type { DummyRuleMap } from "oxlint";

const UI_STYLESHEET = { cwd: "packages/ui", entryPoint: "src/app.css" };

/** CSS の設定を読むルールに、ui の package の CSS を読ませる設定。 */
export const UI_STYLESHEET_RULES = {
  "better-tailwindcss/no-unknown-classes": ["error", UI_STYLESHEET],
  "better-tailwindcss/no-conflicting-classes": ["error", UI_STYLESHEET],
  "better-tailwindcss/no-deprecated-classes": ["error", UI_STYLESHEET],
  "better-tailwindcss/enforce-canonical-classes": ["error", UI_STYLESHEET],
  "better-tailwindcss/enforce-consistent-class-order": ["error", UI_STYLESHEET],
} satisfies DummyRuleMap;

const UNRELATED_VARIABLES = new Set(["^classes$", "^styles?$"]);

/** class を検査するプラグインの設定。 */
export const ADMIN_CLASS_SETTINGS = {
  entryPoint: "src/app/app.css",
  cwd: "apps/admin",
  selectors: [
    ...getDefaultSelectors().filter(
      (selector) =>
        !("name" in selector && UNRELATED_VARIABLES.has(selector.name)),
    ),
    { kind: "attribute", name: ".+ClassName$" },
    {
      kind: "attribute",
      name: ".+ClassName$",
      match: [{ type: "strings" }],
    },
    {
      kind: "variable",
      name: ".+ClassNames?$",
      match: [{ type: "strings" }, { type: "objectValues" }],
    },
    { kind: "callee", name: "^merge$", match: [{ type: "strings" }] },
    {
      kind: "callee",
      name: "^.+$",
      match: [
        {
          type: "objectValues",
          path: String.raw`^class(?:Name)?(?:\[\d+\])*$`,
        },
      ],
    },
  ],
};
