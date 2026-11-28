import type { OxlintOverride } from "oxlint";

import {
  ADMIN_FEATURE_PATTERNS,
  UI_LIBRARY_PATTERNS,
  VARIANT_LIBRARY_PATTERNS,
  WORKSPACE_BUN_GLOBALS,
  WORKSPACE_RUNTIME_PATTERNS,
  restrictApis,
  type RestrictedApis,
  type RestrictedPattern,
} from "./restricted-apis.ts";

const ADMIN_EFFECT_HOOKS = [
  "useHtmlPreferences",
  "usePhotoDrop",
  "useLoadingAnnouncement",
];

/** ほかの層を import させないパスの形。 */
const layerPatterns = (layers: readonly string[], message: string) => [
  {
    group: layers.flatMap((layer) => [`**/${layer}`, `**/${layer}/**`]),
    message,
  },
];

const REACT = ["react", "react-dom"];

const REACT_ARIA = [
  "react-aria-components",
  "react-aria",
  "@internationalized/date",
];

const LAYOUT_LAYERS = {
  layers: ["primitives", "patterns"],
  note: "ui/layout/ は primitives と patterns を import しません(並べ方と文字だけを持つ層)。",
};

const PRIMITIVE_LAYERS = {
  layers: ["patterns"],
  note: "ui/primitives/ は patterns を import しません(patterns が primitives を組み合わせる)。",
};

const NO_LAYERS = { layers: [], note: "" };

/** `ui/` の中のモジュール(挙げた層を除く)と、挙げたライブラリだけを import させるパスの形。 */
const uiImports = (
  libraries: readonly string[],
  { layers, note }: typeof LAYOUT_LAYERS = NO_LAYERS,
): readonly RestrictedPattern[] => [
  {
    group: [
      "**",
      ...libraries.map((name) => `!${name}`),
      ...libraries.map((name) => `*/**/${name}`),
      "!@/ui/**",
      "!./**",
      ...layers.flatMap((layer) => [`@/ui/${layer}`, `@/ui/${layer}/**`]),
    ],
    message: `ui/ で import できるのは、React と、\`@/ui/\` か \`./\` で書く ui/ の中のモジュールと、場所ごとに決めたライブラリだけです(ui/primitives/ は react-aria-components・react-aria・@internationalized/date、Icon の部品は lucide-react、ui/tv.ts は tailwind-variants/config。サブパスは通しません)。業務と配線の値は props で受けます。${note}`,
  },
];

const COMPONENT_LAYERS = layerPatterns(
  ["features"],
  "components/ は features を import しません(複数の feature から使う部品を置く場所)。",
);

const adminApis = ({ imports, globals }: RestrictedApis): RestrictedApis => ({
  imports: {
    ...imports,
    patterns: [...WORKSPACE_RUNTIME_PATTERNS, ...(imports.patterns ?? [])],
  },
  globals: [...WORKSPACE_BUN_GLOBALS, ...globals],
});

const inDirectory = (
  directory: string,
  apis: RestrictedApis,
): OxlintOverride => ({
  files: [
    `**/apps/admin/src/${directory}*.ts`,
    `**/apps/admin/src/${directory}*.tsx`,
  ],
  rules: restrictApis(adminApis(apis)),
});

const inUi = (
  files: string,
  patterns: readonly RestrictedPattern[],
): OxlintOverride => ({
  files: [`**/apps/admin/src/ui/${files}`],
  rules: restrictApis({
    imports: { patterns },
    globals: WORKSPACE_BUN_GLOBALS,
  }),
});

const TRANSLATED_ATTRIBUTES = [
  "actionLabel",
  "actionName",
  "actionPendingLabel",
  "alt",
  "aria-description",
  "aria-label",
  "badge",
  "closeLabel",
  "decrementLabel",
  "description",
  "detail",
  "drawerCloseLabel",
  "drawerLabel",
  "drawerOpenLabel",
  "errorMessage",
  "failedTitle",
  "heading",
  "incompleteMessage",
  "incrementLabel",
  "label",
  "missing",
  "noneLabel",
  "openLabel",
  "optionalLabel",
  "pendingLabel",
  "placeholder",
  "requiredLabel",
  "title",
  "toastCloseLabel",
  "untitled",
]; // 利用者に見えるか、読み上げられる文言を受け取る属性

const SHARED_UI_JSX_DEPTH = 6; // ライブラリの入れ子を包む共通の部品
const FEATURE_UI_JSX_DEPTH = 5; // feature や components の見た目を組む部品
const COMPOSED_JSX_DEPTH = 4; // 部品を組むだけの場所

const SINGLE_COMPONENT_FILES = [
  "**/apps/admin/src/**/*.tsx",
  "**/apps/admin/.storybook/**/*.tsx",
];

/** 管理画面の境界を守る設定(後に書いたものが勝つ)。 */
export const ADMIN_OVERRIDES: readonly OxlintOverride[] = [
  { files: ["apps/admin/**"], env: { browser: true } },
  {
    files: ["**/apps/admin/**"],
    rules: {
      "project/no-effect-outside-allowed-hook": [
        "error",
        { allowedHooks: ADMIN_EFFECT_HOOKS },
      ],
    },
  },
  inDirectory("**/", {
    imports: {
      patterns: [...VARIANT_LIBRARY_PATTERNS, ...UI_LIBRARY_PATTERNS],
    },
    globals: [],
  }),
  inDirectory("components/**/", {
    imports: {
      patterns: [
        ...VARIANT_LIBRARY_PATTERNS,
        ...UI_LIBRARY_PATTERNS,
        ...COMPONENT_LAYERS,
      ],
    },
    globals: [],
  }),
  inUi("**/*.{ts,tsx}", uiImports(REACT)),
  inUi(
    "primitives/**/*.{ts,tsx}",
    uiImports([...REACT, ...REACT_ARIA], PRIMITIVE_LAYERS),
  ),
  inUi(
    "primitives/graphics/icon.tsx",
    uiImports([...REACT, ...REACT_ARIA, "lucide-react"], PRIMITIVE_LAYERS),
  ),
  inUi("layout/**/*.{ts,tsx}", uiImports(REACT, LAYOUT_LAYERS)),
  inUi("tv.ts", uiImports([...REACT, "tailwind-variants/config"])),
  {
    files: ["**/apps/admin/src/{features,components,ui}/**/*.{ts,tsx}"],
    excludeFiles: ["**/__tests__/**", "**/__stories__/**"],
    rules: {
      "project/admin-module-location": [
        "error",
        {
          effectfulModules: [
            "features/auth/create-auth-gate.ts",
            "features/auth/webauthn/create-authenticator.ts",
            "features/auth/webauthn/create-browser-web-authn.ts",
            "features/deploy-tokens/issue/copy-text.ts",
            "features/fixed-pages/content-form.ts",
            "features/fixed-pages/editor/create-editor-values.ts",
            "features/images/upload/upload-value.ts",
            "ui/primitives/form-fields/focus-first-invalid-field.ts",
          ],
        },
      ],
    },
  },
  {
    files: ["**/apps/admin/src/**/*.ts"],
    rules: {
      "project/no-react-in-logic": "error",
      "project/require-sibling-test": "error",
    },
  },
  {
    files: SINGLE_COMPONENT_FILES,
    rules: { "react/no-multi-comp": "error" },
  },
  {
    files: ["**/apps/admin/src/**/*.tsx"],
    excludeFiles: [
      "**/__tests__/**",
      "**/__stories__/**",
      "**/apps/admin/src/testing/**",
    ],
    rules: { "project/no-jsx-logic": "error" },
  },
  {
    files: ["**/apps/admin/src/**/*.tsx"],
    rules: {
      "react/jsx-no-literals": [
        "error",
        { allowedStrings: [""], restrictedAttributes: TRANSLATED_ATTRIBUTES },
      ],
    },
  },
  {
    files: ["**/apps/admin/src/testing/**"],
    rules: { "react/jsx-no-literals": "off", "react/no-multi-comp": "off" },
  },
  {
    files: ["**/apps/admin/src/**/*.tsx"],
    rules: { "react/jsx-max-depth": ["error", { max: COMPOSED_JSX_DEPTH }] },
  },
  {
    files: [
      "**/apps/admin/src/features/*/ui/**/*.tsx",
      "**/apps/admin/src/components/*/ui/**/*.tsx",
    ],
    rules: { "react/jsx-max-depth": ["error", { max: FEATURE_UI_JSX_DEPTH }] },
  },
  {
    files: [
      "**/apps/admin/src/ui/**/*.tsx",
      "**/apps/admin/src/**/__stories__/**",
      "**/apps/admin/src/**/__tests__/**",
      "**/apps/admin/src/testing/**",
    ],
    rules: { "react/jsx-max-depth": ["error", { max: SHARED_UI_JSX_DEPTH }] },
  },
  {
    files: [
      "**/apps/admin/src/features/**/*.ts",
      "**/apps/admin/src/features/**/*.tsx",
    ],
    rules: restrictApis({
      imports: { patterns: ADMIN_FEATURE_PATTERNS },
      globals: WORKSPACE_BUN_GLOBALS,
    }),
  },
  inDirectory("**/__stories__/", {
    imports: {
      patterns: [...VARIANT_LIBRARY_PATTERNS, ...UI_LIBRARY_PATTERNS],
    },
    globals: [],
  }),
  {
    files: ["**/apps/admin/src/**/__stories__/**"],
    rules: {
      "project/require-sibling-test": "off",
      "react/jsx-no-literals": "off",
      "react/no-multi-comp": "off",
    },
  },
  {
    files: [
      "**/apps/admin/src/**/__tests__/*.ts",
      "**/apps/admin/src/**/__tests__/*.tsx",
    ],
    rules: {
      ...restrictApis({
        imports: {
          patterns: [...VARIANT_LIBRARY_PATTERNS, ...UI_LIBRARY_PATTERNS],
        },
        globals: [],
      }),
      "react/jsx-no-literals": "off",
      "react/no-multi-comp": "off",
    },
  },
];
