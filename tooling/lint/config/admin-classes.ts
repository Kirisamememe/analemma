import { getDefaultSelectors } from "eslint-plugin-better-tailwindcss/api/defaults";
import type { AllowWarnDeny, OxlintOverride } from "oxlint";

import {
  type ClassRestriction as Restriction,
  CONTENT_CONTAINER,
  NO_ADMIN_UTILITY_IN_UI,
  NO_CONTAINER_DEF,
  NO_CONTAINER_QUERY_IN_UI,
  NO_MAX_VARIANT,
  NO_NAMED_CONTAINER_DEF,
  NO_NAMED_CONTAINER_QUERY,
  NO_VIEWPORT_QUERY_IN_UI,
} from "./admin-responsive.ts";

export { ADMIN_ONLY_CLASSES } from "./admin-responsive.ts";

/** `no-restricted-classes` の options。 */
type RestrictOptions = {
  /** 止める class の形。 */
  readonly restrict: readonly Restriction[];
};

/** 余白と gap で使う目盛り。 */
export const SPACING_SCALE = [
  "0",
  "0.5",
  "1",
  "1.5",
  "2",
  "3",
  "4",
  "6",
  "8",
  "12",
] as const;

const VARIANTS = "^(?:[^:]+:)*";
const SCALE = "2xs|xs|sm|base|lg|xl|2xl|3xl|4xl|5xl";
const SPACING = SPACING_SCALE.map((value) => value.replaceAll(".", "\\."));
const OPACITY = ["5", "10", "15", "20", "30", "40", "60", "80"];
const SIDES = "(?:[xytrblse]|bs|be)?";
const SPACING_UTILITIES = `gap-[xy]|gap(?!-[xy]-)|p${SIDES}|m${SIDES}|scroll-p${SIDES}|scroll-m${SIDES}`; // gap-x-3 の x-3 を値と読まない
const BORDER = "border(?:-[xytrblse]|-bs|-be)?";
const MODIFIER = "(?:/[^/]+)?";

/** 管理画面の文字の役割で使う、文字の大きさと行間の組。 */
export const TEXT_PAIRS = [
  "2xs/base",
  "xs/lg",
  "sm/xl",
  "sm/2xl",
  "base/2xl",
  "lg/2xl",
  "xl/3xl",
  "2xl/3xl",
  "3xl/5xl",
] as const;

/** theme.css の色ごとに、使ってよい utility(`border` は辺ごとの border も含む)。 */
export const COLOR_USAGE: Readonly<Record<string, readonly string[]>> = {
  canvas: ["bg"],
  surface: ["bg"],
  "surface-muted": ["bg"],
  "surface-inset": ["bg"],
  "surface-raised": ["bg"],
  "surface-strong": ["bg"],
  fg: ["text", "fill", "stroke", "bg"],
  "fg-muted": ["text", "fill", "stroke"],
  line: ["border", "divide"],
  "line-strong": ["border"],
  focus: [],
  primary: ["bg", "border"],
  "on-primary": ["text", "fill", "stroke"],
  "danger-strong": ["bg"],
  "on-danger-strong": ["text", "fill", "stroke"],
  accent: ["bg", "text", "border", "outline", "fill", "stroke"],
  info: ["bg", "text", "border", "fill", "stroke"],
  success: ["bg", "text", "border", "fill", "stroke"],
  warning: ["bg", "text", "border", "fill", "stroke"],
  danger: ["bg", "text", "border", "outline", "fill", "stroke"],
  "on-info": ["text", "fill", "stroke"],
  "on-success": ["text", "fill", "stroke"],
  "on-warning": ["text", "fill", "stroke"],
  "on-danger": ["text", "fill", "stroke"],
  scrim: ["bg"],
  "on-media": ["text", "fill", "stroke"],
};

const EDGE_HINT =
  "ほかの中身の上に浮いた面の縁は edge-outer、領域の1辺は edge-t・edge-b・edge-l・edge-r、無地の面を囲む線は border で描きます(packages/ui/DECISIONS.md の「枠と面の境界」)。";

/** 色を outline に手書きしたときに、診断の文言へ足す直し方。 */
const COLOR_HINTS: Readonly<Record<string, string>> = {
  fg: EDGE_HINT,
  line: EDGE_HINT,
};

/** 不透明度を付けない、面の色。 */
const OPAQUE_COLORS = [
  "canvas",
  "surface",
  "surface-muted",
  "surface-inset",
  "surface-raised",
  "surface-strong",
];

/** 部品が読んでよい、実行時に決まる CSS 変数。 */
export const READABLE_VARIABLES = [
  "--trigger-width",
  "--visual-viewport-height",
  "--media-aspect",
  "--scroll-thumb-size",
  "--scroll-thumb-position",
  "--scroll-view-limit",
] as const;

/** 画面のコード(ui/ の外)が書いてよい class。 */
export const SCREEN_CLASSES = ["grow", "shrink-0", "truncate"] as const;

const COLORS = Object.keys(COLOR_USAGE).toSorted(
  (left, right) => right.length - left.length,
);

const colorRestriction = (color: string): Restriction => {
  const allowed = COLOR_USAGE[color] ?? [];

  const utilities = allowed.map((utility) =>
    utility === "border" ? BORDER : utility,
  );

  const usage = utilities.length === 0 ? "(?!)" : `(?:${utilities.join("|")})`;
  const longer = COLORS.filter((other) => other.endsWith(`-${color}`));

  const notLonger =
    longer.length === 0 ? "" : `(?!.*-(?:${longer.join("|")})${MODIFIER}$)`;

  return {
    pattern: `${VARIANTS}(?!${usage}-${color}${MODIFIER}$)(?!rounded(?:-[a-z]{1,2})?-)(?!whitespace-)${notLonger}[a-z\\-]+-${color}${MODIFIER}$`,
    message:
      allowed.length === 0
        ? `${color} は class にせず、theme.css の utility の中でだけ使います。`
        : `${color} は ${allowed.join("・")} の色にだけ使います。${COLOR_HINTS[color] ?? ""}`,
  };
};

const UI_RESTRICTIONS: readonly Restriction[] = [
  {
    pattern: "\\[",
    message:
      "任意の値・任意のプロパティ・任意の variant([…])は使いません。theme.css の役割か、部品の props を使います。",
  },
  {
    pattern: `\\((?!(?:[a-z\\-]+:)?(?:${READABLE_VARIABLES.join("|")})\\))`,
    message: `CSS 変数を直接読めるのは ${READABLE_VARIABLES.join("・")} だけです。`,
  },
  {
    pattern: "(?:^|:|-)dark:",
    message:
      "dark: は使いません。light と dark は theme.css の light-dark() で決めます。",
  },
  { pattern: "(?:^|:)!|!$", message: "!(!important)は使いません。" },
  {
    pattern: "(?:^|:|-)(?:data|aria)-",
    message: "状態は theme.css の is-*: の variant で書きます。",
  },
  {
    pattern: `${VARIANTS}-?z-\\d+$`,
    message: "重ね順は z-sticky・z-overlay・z-toast を使います。",
  },
  {
    pattern: `${VARIANTS}outline-none$`,
    message:
      "outline-none の代わりに outline-hidden を使います(forced-colors で線が残る)。",
  },
  {
    pattern: `${VARIANTS}(?!(?:[pm]|scroll-p)[xy]-panel$)-?(?:${SPACING_UTILITIES})-(?!(?:${SPACING.join("|")}|auto)$)`,
    message: `余白は ${SPACING.join("・").replaceAll("\\", "")} の目盛りを使います。パネルの両端には、padding・margin・scroll-padding の x・y に panel も使えます。`,
  },
  {
    pattern: `${VARIANTS}(?!my-panel$)(?:m|my|mt|mb|mbs|mbe)-(?!(?:0|auto)$)`,
    message: "上下の正の margin は使わず、親の gap で空けます。",
  },
  {
    pattern: `${VARIANTS}-?space-[xy]-`,
    message: "space-x/y は使わず、親の gap で空けます。",
  },
  {
    pattern: `${VARIANTS}leading-`,
    message: "行間は、文字の大きさと組で書きます(text-sm/xl)。",
  },
  {
    pattern: `${VARIANTS}text-(?:${SCALE})$`,
    message: "文字の大きさは、行間と組で書きます(text-sm/xl)。",
  },
  {
    pattern: `${VARIANTS}text-\\((?!color:)[a-z\\-]+:`,
    message:
      "文字の大きさは、theme.css の目盛りで書きます(型を付けた CSS 変数では書きません)。",
  },
  {
    pattern: `${VARIANTS}font-\\d+$`,
    message: "文字の太さは、font-normal・font-semibold・font-bold で書きます。",
  },
  {
    pattern: `${VARIANTS}(?:(?:duration|delay)-\\d+|ease-(?:linear|in|out|in-out)|(?:inset-)?ring(?:-\\d+)?|opacity-(?!(?:0|100)$).+|bg-(?:linear|radial|conic).*|(?:from|via|to)-.*)$`,
    message: "theme.css に無い値です(Tailwind CSS の既定から残っているもの)。",
  },
  {
    pattern: `${VARIANTS}[a-z\\-]+-(?:${OPAQUE_COLORS.join("|")})/`,
    message:
      "面の色(canvas・surface・surface-muted・surface-inset・surface-raised・surface-strong)には不透明度を付けません。",
  },
  {
    pattern: `${VARIANTS}(?!text-(?:${SCALE})/)[a-z\\-]+-(?:${COLORS.join("|")}|current|transparent|inherit|\\([^)]*\\))/(?!(?:${OPACITY.join("|")})$)[^/]+$`,
    message: `色の不透明度は ${OPACITY.join("・")} だけです。`,
  },
];

const COLOR_USAGE_RESTRICTIONS = COLORS.map((color) => colorRestriction(color));

const TYPOGRAPHY_OUTSIDE_ROLES: Restriction = {
  pattern: `${VARIANTS}(?:text-(?:${SCALE})/|font-(?:normal|semibold|bold)$)`,
  message:
    "文字の大きさと太さは ui/typography/styles.ts の役割だけで決めます。Text・Heading などの部品を使います。",
};

const LINE_STRONG_OUTSIDE_PRIMITIVES: Restriction = {
  pattern: `${VARIANTS}[a-z\\-]+-line-strong${MODIFIER}$`,
  message:
    "line-strong は、ui/primitives/ の、入力を受ける部品の枠と、つかんでいる行の枠にだけ使います。",
};

const NO_BORDER_BESIDE_IMAGE: Restriction = {
  pattern: `${VARIANTS}(?:border|divide)(?!-(?:spacing(?:-|$)|collapse$|separate$))(?:-|$)`,
  message: `画像ビューアの線は、隣に画像が来るので border で描きません。${EDGE_HINT}`,
};

const UNLISTED_TEXT_PAIR: Restriction = {
  pattern: `${VARIANTS}text-(?!(?:${TEXT_PAIRS.join("|")})$)(?:${SCALE})/`,
  message: `文字の大きさと行間の組は ${TEXT_PAIRS.join("・")} だけです。`,
};

const SCREEN_RESTRICTION: Restriction = {
  pattern: `^(?!(?:${SCREEN_CLASSES.join("|")})$)`,
  message: `画面のコードは、並べ方・文字・色の class を書かず、ui/ の部品と props を使います(書けるのは ${SCREEN_CLASSES.join("・")} だけ)。`,
};

const PLAIN_SR_ONLY: Restriction = {
  pattern: "^sr-only$",
  message:
    "読み上げにだけ渡す中身は、sr-only を書かずに VisuallyHidden(@analemma/ui/primitives/visually-hidden)で包みます。変わるたびに読み上げに伝える知らせは Announcement を使います。",
};

const FLEX_COLUMN: Restriction = {
  pattern: "^(?!(?:sm|@sm|@md):flex-col$)(?:[^:]+:)*flex-col$",
  message:
    "縦に並べるときは、flex-col を書かずに VStack(@analemma/ui/layout)を使います。",
};

const FLEX: Restriction = {
  pattern: "^(?!(?:sm|@sm|@md):flex$)(?:[^:]+:)*flex$",
  message:
    "横に並べるときは、flex を書かずに HStack(@analemma/ui/layout)を使います。",
};

const MIN_WIDTH_ZERO: Restriction = {
  pattern: "^(?:[^:]+:)*min-w-0$",
  message:
    "min-w-0 は VStack・HStack・Text(truncate)・Fieldset が持つため管理画面では書きません。幅の上限が必要なら max-w-full を使います。",
};

const restrictClasses = (
  restrict: readonly Restriction[],
): [AllowWarnDeny, RestrictOptions] => ["error", { restrict }];

const UI_SOURCE = "packages/ui/src/";
const COLOR_SPECIMEN = `${UI_SOURCE}specimens/color-specimen.tsx`;
const IMAGE_VIEWER = "apps/admin/src/features/images/ui/viewer/";
const TYPOGRAPHY_ROLES = `${UI_SOURCE}typography/styles.ts`;

const uiClassRestrictions = (file: string): readonly Restriction[] => [
  ...UI_RESTRICTIONS,
  ...(file === COLOR_SPECIMEN ? [] : COLOR_USAGE_RESTRICTIONS),
  file === TYPOGRAPHY_ROLES ? UNLISTED_TEXT_PAIR : TYPOGRAPHY_OUTSIDE_ROLES,
  ...(file.startsWith(`${UI_SOURCE}primitives/`) || file === COLOR_SPECIMEN
    ? []
    : [LINE_STRONG_OUTSIDE_PRIMITIVES]),
  ...(file.startsWith(IMAGE_VIEWER) ? [NO_BORDER_BESIDE_IMAGE] : []),
  NO_MAX_VARIANT,
  NO_NAMED_CONTAINER_QUERY,
  file === CONTENT_CONTAINER ? NO_NAMED_CONTAINER_DEF : NO_CONTAINER_DEF,
  ...(file.startsWith(UI_SOURCE)
    ? [
        NO_CONTAINER_QUERY_IN_UI,
        NO_VIEWPORT_QUERY_IN_UI,
        NO_ADMIN_UTILITY_IN_UI,
      ]
    : [PLAIN_SR_ONLY, FLEX_COLUMN, FLEX, MIN_WIDTH_ZERO]),
];

const ADMIN_UI = [
  "**/apps/admin/src/features/*/ui/**",
  "**/apps/admin/src/components/*/ui/**",
];

const ADMIN_SOURCES = ["ts", "tsx", "mts", "cts", "js", "jsx", "mjs", "cjs"];

/** 管理画面の、Tailwind CSS の class の検査(後に書いたものが勝つ)。 */
export const ADMIN_CLASS_OVERRIDES: readonly OxlintOverride[] = [
  {
    files: ["apps/admin", "apps/storybook", "packages/ui"].flatMap((root) =>
      ADMIN_SOURCES.map((extension) => `**/${root}/src/**/*.${extension}`),
    ),
    jsPlugins: [
      {
        name: "better-tailwindcss",
        specifier: "eslint-plugin-better-tailwindcss",
      },
    ],
    rules: {
      "better-tailwindcss/no-unknown-classes": "error",
      "better-tailwindcss/no-conflicting-classes": "error",
      "better-tailwindcss/no-duplicate-classes": "error",
      "better-tailwindcss/no-deprecated-classes": "error",
      "better-tailwindcss/no-unnecessary-whitespace": "error",
      "better-tailwindcss/enforce-canonical-classes": "error",
      "better-tailwindcss/enforce-consistent-class-order": "error",
      "better-tailwindcss/no-restricted-classes": restrictClasses([
        SCREEN_RESTRICTION,
      ]),
      "project/styling-boundary": ["error", { area: "screen" }],
    },
  },
  {
    files: ["**/apps/admin/src/features/**", "**/apps/admin/src/components/**"],
    rules: {
      "project/styling-boundary": ["error", { area: "unstyled" }],
    },
  },
  {
    files: ["**/packages/ui/src/**", ...ADMIN_UI],
    rules: {
      "better-tailwindcss/no-restricted-classes": restrictClasses(
        uiClassRestrictions(UI_SOURCE),
      ),
      "project/styling-boundary": ["error", { area: "design-system" }],
      "project/max-classes-per-string": ["error", { max: 8 }],
    },
  },
  {
    files: ADMIN_UI,
    rules: {
      "better-tailwindcss/no-restricted-classes": restrictClasses(
        uiClassRestrictions("apps/admin/src/"),
      ),
      "project/styling-boundary": ["error", { area: "ui" }],
    },
  },
  {
    files: ["**/packages/ui/src/primitives/**"],
    rules: {
      "better-tailwindcss/no-restricted-classes": restrictClasses(
        uiClassRestrictions(`${UI_SOURCE}primitives/`),
      ),
    },
  },
  {
    files: [`**/${IMAGE_VIEWER}**`],
    rules: {
      "better-tailwindcss/no-restricted-classes": restrictClasses(
        uiClassRestrictions(IMAGE_VIEWER),
      ),
    },
  },
  {
    files: [`**/${COLOR_SPECIMEN}`],
    rules: {
      "better-tailwindcss/no-restricted-classes": restrictClasses(
        uiClassRestrictions(COLOR_SPECIMEN),
      ),
    },
  },
  {
    files: [`**/${CONTENT_CONTAINER}`],
    rules: {
      "better-tailwindcss/no-restricted-classes": restrictClasses(
        uiClassRestrictions(CONTENT_CONTAINER),
      ),
    },
  },
  {
    files: [`**/${TYPOGRAPHY_ROLES}`],
    rules: {
      "better-tailwindcss/no-restricted-classes": restrictClasses(
        uiClassRestrictions(TYPOGRAPHY_ROLES),
      ),
    },
  },
];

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
