import type { OxlintOverride } from "oxlint";

import {
  ADMIN_FEATURE_PATTERNS,
  LOCAL_STORE_PATTERNS,
  UI_LIBRARY_PATTERNS,
  VARIANT_LIBRARY_PATTERNS,
  WORKSPACE_BUN_GLOBALS,
  WORKSPACE_RUNTIME_PATTERNS,
  restrictApis,
  type RestrictedApis,
  type RestrictedPattern,
} from "./restricted-apis.ts";

const ADMIN_EFFECT_HOOKS = [
  "useBarPassing",
  "useHtmlPreferences",
  "useImageDrop",
  "useLoadingAnnouncement",
  "useUploadStop",
];

/** ほかの層を import させないパスの形。 */
const layerPatterns = (layers: readonly string[], message: string) => [
  {
    group: layers.flatMap((layer) => [`**/${layer}`, `**/${layer}/**`]),
    message,
  },
];

/** 管理画面と、デザインシステムの package(ui)の `src/` の中の、パスの形。 */
const adminSources = (...patterns: readonly string[]): string[] =>
  ["apps/admin", "packages/ui"].flatMap((root) =>
    patterns.map((pattern) => `**/${root}/src/${pattern}`),
  );

const REACT = ["react", "react-dom"];

const REACT_ARIA = [
  "react-aria-components",
  "react-aria",
  "@internationalized/date",
];

const LAYOUT_LAYERS = {
  layers: ["primitives", "patterns"],
  note: "ui/layout/ と ui/typography/ は primitives と patterns を import しません(並べ方・枠・文字だけを持つ層)。",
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
      "!@analemma/ui/**",
      "!./**",
      ...layers.flatMap((layer) => [
        `@analemma/ui/${layer}`,
        `@analemma/ui/${layer}/**`,
      ]),
    ],
    message: `ui/ で import できるのは、React と、\`@analemma/ui/\` か \`./\` で書く ui/ の中のモジュールと、場所ごとに決めたライブラリだけです(ui/primitives/ は react-aria-components・react-aria・@internationalized/date、Icon の部品は lucide-react、ui/tv.ts は tailwind-variants/config、ui/patterns/diff/logic/ は diff。サブパスは通しません)。業務のデータや、router・query・フォームなどのライブラリから得る値は、props で受けます。${note}`,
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

const LIBRARY_IMPORTS: RestrictedApis = {
  imports: {
    patterns: [
      ...VARIANT_LIBRARY_PATTERNS,
      ...UI_LIBRARY_PATTERNS,
      ...LOCAL_STORE_PATTERNS,
    ],
  },
  globals: [],
};

const inUi = (
  files: string,
  patterns: readonly RestrictedPattern[],
): OxlintOverride => ({
  files: [`**/packages/ui/src/${files}`],
  rules: restrictApis({
    imports: { patterns },
    globals: WORKSPACE_BUN_GLOBALS,
  }),
});

const TRANSLATED_ATTRIBUTES = [
  "actionLabel",
  "actionName",
  "actionPendingLabel",
  "activeLabel",
  "alt",
  "aria-description",
  "aria-label",
  "badge",
  "cancelLabel",
  "closeLabel",
  "collapseLabel",
  "confirmLabel",
  "decrementLabel",
  "description",
  "detail",
  "drawerCloseLabel",
  "drawerLabel",
  "drawerOpenLabel",
  "errorMessage",
  "expandLabel",
  "failedTitle",
  "fixLabel",
  "heading",
  "incompleteMessage",
  "incrementLabel",
  "kindLabel",
  "label",
  "missing",
  "moreLabel",
  "noneLabel",
  "openLabel",
  "optionalLabel",
  "parentLabel",
  "pendingLabel",
  "placeholder",
  "removeLabel",
  "requiredLabel",
  "title",
  "toastCloseLabel",
  "untitled",
]; // 利用者に見えるか、読み上げられる文言を受け取る属性

const SHARED_UI_JSX_DEPTH = 6; // ライブラリの入れ子を包む共通の部品
const FEATURE_UI_JSX_DEPTH = 5; // feature や components の見た目を組む部品
const COMPOSED_JSX_DEPTH = 4; // 部品を組むだけの場所

const SINGLE_COMPONENT_FILES = [
  ...adminSources("**/*.tsx"),
  "**/apps/storybook/.storybook/**/*.tsx",
];

/** 管理画面の境界を守る設定(後に書いたものが勝つ)。 */
export const ADMIN_OVERRIDES: readonly OxlintOverride[] = [
  {
    files: ["apps/admin/**", "apps/storybook/**", "packages/ui/**"],
    env: { browser: true },
  },
  {
    files: ["**/apps/admin/**", "**/apps/storybook/**", "**/packages/ui/**"],
    rules: {
      "project/no-effect-outside-allowed-hook": [
        "error",
        { allowedHooks: ADMIN_EFFECT_HOOKS },
      ],
    },
  },
  inDirectory("**/", LIBRARY_IMPORTS),
  inDirectory("local-store/", {
    imports: {
      patterns: [...VARIANT_LIBRARY_PATTERNS, ...UI_LIBRARY_PATTERNS],
    },
    globals: [],
  }),
  {
    files: ["**/apps/storybook/src/**/*.ts", "**/apps/storybook/src/**/*.tsx"],
    rules: restrictApis(adminApis(LIBRARY_IMPORTS)),
  },
  inDirectory("components/**/", {
    imports: {
      patterns: [
        ...VARIANT_LIBRARY_PATTERNS,
        ...UI_LIBRARY_PATTERNS,
        ...LOCAL_STORE_PATTERNS,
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
  inUi("typography/**/*.{ts,tsx}", uiImports(REACT, LAYOUT_LAYERS)),
  inUi("tv.ts", uiImports([...REACT, "tailwind-variants/config"])),
  inUi("patterns/diff/logic/*.ts", uiImports([...REACT, "diff"])),
  {
    files: [
      "**/apps/admin/src/{features,components}/**/*.{ts,tsx}",
      "**/packages/ui/src/**/*.{ts,tsx}",
    ],
    excludeFiles: ["**/__tests__/**"],
    rules: {
      "project/admin-module-location": [
        "error",
        {
          effectfulModules: [
            "features/articles/editor/create-body-images.ts",
            "features/articles/editor/create-body-mount.ts",
            "features/articles/editor/open-markdown-editor.ts",
            "features/articles/editor/title-sync.ts",
            "features/articles/saving/create-article-session.ts",
            "features/articles/saving/create-save-scheduler.ts",
            "features/articles/new-slug-suffix.ts",
            "features/articles/value-store.ts",
            "features/auth/create-auth-gate.ts",
            "features/auth/webauthn/create-authenticator.ts",
            "features/auth/webauthn/create-browser-web-authn.ts",
            "features/page-modules/editor/create-editor-values.ts",
            "features/images/upload/upload-value.ts",
            "ui/primitives/form-fields/focus/focus-first-invalid-field.ts",
            "ui/primitives/form-fields/focus/show-field.ts",
            "ui/primitives/overlays/toast/toast-store.ts",
          ],
        },
      ],
    },
  },
  {
    files: adminSources("**/*.ts"),
    rules: {
      "project/no-react-in-logic": "error",
      "project/require-sibling-test": "error",
    },
  },
  {
    files: ["**/apps/storybook/src/**/*.ts"],
    rules: { "project/no-react-in-logic": "error" },
  },
  {
    files: SINGLE_COMPONENT_FILES,
    rules: { "react/no-multi-comp": "error" },
  },
  {
    files: ["**/apps/admin/src/**/*.tsx"],
    excludeFiles: ["**/__tests__/**", "**/apps/admin/src/testing/**"],
    rules: {
      "project/no-hardcoded-href": "error",
      "project/no-raw-typography": "error",
    },
  },
  {
    files: ["**/apps/admin/src/{routes,features,components}/**/*.tsx"],
    excludeFiles: [
      "**/apps/admin/src/features/*/ui/**",
      "**/apps/admin/src/components/*/ui/**",
      "**/__tests__/**",
      "**/apps/admin/src/testing/**",
    ],
    rules: {
      "project/no-native-element-outside-ui": "error",
    },
  },
  {
    files: adminSources("**/*.tsx"),
    excludeFiles: ["**/__tests__/**", "**/apps/admin/src/testing/**"],
    rules: {
      "project/no-jsx-logic": "error",
      "project/no-separator-in-overlay": "error",
      "project/props-type-name": "error",
      "project/require-multiple-children": "error",
    },
  },
  {
    files: adminSources("**/*.tsx"),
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
    files: adminSources("**/*.tsx"),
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
      "**/packages/ui/src/**/*.tsx",
      ...adminSources("**/__tests__/**"),
      "**/apps/admin/src/testing/**",
      "**/apps/storybook/src/**/*.tsx",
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
  {
    files: [
      ...adminSources("**/__tests__/*.ts", "**/__tests__/*.tsx"),
      "**/apps/storybook/src/**/__tests__/*.ts",
      "**/apps/storybook/src/**/__tests__/*.tsx",
    ],
    rules: {
      ...restrictApis(LIBRARY_IMPORTS),
      "react/jsx-no-literals": "off",
      "react/no-multi-comp": "off",
    },
  },
];
