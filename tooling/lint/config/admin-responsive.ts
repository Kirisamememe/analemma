/** `no-restricted-classes` で止める class の形。 */
export type ClassRestriction = {
  /** class に当てる正規表現。 */
  readonly pattern: string;
  /** 診断の文言。 */
  readonly message: string;
};

/** `@container` 定義を許可する管理画面のレイアウト部品。 */
export const CONTENT_CONTAINER =
  "apps/admin/src/components/shell/ui/content-container.tsx";

/** 管理画面固有の CSS(`apps/admin/src/app/`)で定義する utility・animation。 */
export const ADMIN_ONLY_CLASSES = [
  "aspect-image",
  "page-drop-frame",
  "below-page-bar",
  "h-image-preview",
  "image-dimmed",
  "image-caption-background",
  "max-h-field-image",
  "max-h-viewer-image",
  "image-tile-enter-animation",
  "page-enter-animation",
  "loading-state-animation",
  "json-key",
  "json-text",
  "json-literal",
  "json-mark",
  "article-editor-colors",
  "article-source-editor",
  "article-wysiwyg-beside-source",
  "article-source-wrap-toggle",
] as const;

/** モバイルファースト違反の `max-*`・`@max-*` を止める制限。 */
export const NO_MAX_VARIANT: ClassRestriction = {
  pattern: "^(?:[^:]+:)*@?max-[^:]+:",
  message:
    "レスポンシブはモバイルファーストで書き、max-*・@max-* の variant は使いません(sm:・@sm:・@md: を使います)。",
};

/** 名前付き container query を止める制限。 */
export const NO_NAMED_CONTAINER_QUERY: ClassRestriction = {
  pattern: "^(?:[^:]+:)*@[^:]+/[^:]+:",
  message:
    "名前付きの container query(@sm/name: など)は使いません。ContentContainer を基準に無名の @sm:・@md: だけを使います。",
};

/** 名前付き `@container/name` 定義を止める制限。 */
export const NO_NAMED_CONTAINER_DEF: ClassRestriction = {
  pattern: "^(?:[^:]+:)*@container/",
  message:
    "名前付きの @container/name は使いません。ContentContainer の無名 @container だけを使います。",
};

/** `ContentContainer` 以外での `@container` 定義を止める制限。 */
export const NO_CONTAINER_DEF: ClassRestriction = {
  pattern: "^(?:[^:]+:)*@container(?:/|$)",
  message:
    "@container の定義は apps/admin/src/components/shell/ui/content-container.tsx だけに限定しています。",
};

/** `packages/ui` 内での container query を止める制限。 */
export const NO_CONTAINER_QUERY_IN_UI: ClassRestriction = {
  pattern: "^(?:[^:]+:)*@[^:]+:",
  message:
    "container query(@sm:・@md:)は管理画面側の責務です。packages/ui では使いません。",
};

/** `packages/ui` 内での viewport ブレークポイントを止める制限。 */
export const NO_VIEWPORT_QUERY_IN_UI: ClassRestriction = {
  pattern: "^(?:[^:]+:)*sm:",
  message:
    "packages/ui の部品は viewport のブレークポイント(sm:)に依存させません。画面幅の切り替えは管理画面側で行います。",
};

/** `packages/ui` 内での管理画面固有 utility・animation を止める制限。 */
export const NO_ADMIN_UTILITY_IN_UI: ClassRestriction = {
  pattern: `^(?:[^:]+:)*(?:${ADMIN_ONLY_CLASSES.join("|")})$`,
  message:
    "管理画面固有の utility・animation は packages/ui から参照できません。",
};
