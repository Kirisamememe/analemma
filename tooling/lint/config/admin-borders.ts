const STATE_BORDER_COLORS = [
  "border-info",
  "border-success",
  "border-warning",
  "border-danger",
];

/** 部品ごとに許可する border と outline の class。 */
export const BORDER_CLASSES: Readonly<Record<string, readonly string[]>> = {
  "apps/admin/src/features/images/ui/upload/image-drop-hint.tsx": [
    "drop-target",
  ],
  "packages/ui/src/primitives/form-fields/field-control.ts": [
    "border",
    "border-line-strong",
    "is-invalid:border-danger",
    "not-forced-colors:is-invalid:outline-danger",
  ],
  "packages/ui/src/primitives/form-fields/choices/choice-mark-style.ts": [
    "border",
    "border-line-strong",
    "group-is-selected:border-primary",
    "group-is-invalid:border-danger",
    "not-forced-colors:group-is-invalid:outline-danger",
  ],
  "packages/ui/src/primitives/form-fields/number/step-button.tsx": ["border-s"],
  "packages/ui/src/primitives/button/button.tsx": [
    "border",
    "border-transparent",
    "border-accent/80",
  ],
  "apps/admin/src/components/actions/ui/dashed-button.tsx": [
    "border-dashed",
    "border-line",
  ],
  "apps/admin/src/features/deploy-tokens/ui/token-value.tsx": ["border"],
  "packages/ui/src/primitives/badge.tsx": [
    "border",
    "border-transparent",
    ...STATE_BORDER_COLORS,
  ],
  "packages/ui/src/primitives/notice.tsx": ["border", ...STATE_BORDER_COLORS],
  "apps/admin/src/components/images/ui/field/image-field-status.tsx": [
    "border",
    "border-dashed",
  ],
  "apps/admin/src/components/images/ui/image-tile-body.tsx": [
    "border",
    "border-dashed",
  ],
  "apps/admin/src/features/images/ui/upload/image-preview.tsx": [
    "border",
    "border-dashed",
  ],
  "apps/admin/src/components/images/ui/image-radio.tsx": [
    "border-2",
    "border-current",
    "forced-colors:outline",
  ],
  "apps/admin/src/components/states/ui/state-panel.tsx": [
    "border",
    "border-dashed",
  ],
  "apps/admin/src/features/page-modules/ui/article-collection/collection-card.tsx":
    ["border"],
  "apps/admin/src/features/page-modules/ui/article-collection/collection-row.tsx":
    ["border", "border-dashed"],
  "apps/admin/src/features/page-modules/ui/group-marker.tsx": [
    "border-2",
    "border-s-2",
    "border-danger",
  ],
  "apps/admin/src/features/page-modules/ui/nest-line.tsx": [
    "border-2",
    "border-s-2",
    "border-b-2",
  ],
  "packages/ui/src/primitives/graphics/spinner.tsx": [
    "border-2",
    "border-icon",
    "border-current",
    "border-t-transparent",
  ],
  "packages/ui/src/primitives/overlays/toast/toast.tsx": [
    "border",
    "border-transparent",
  ],
  "packages/ui/src/primitives/navigation/scroll/scroll-view.tsx": [
    "forced-colors:after:border-2",
  ],
  "packages/ui/src/primitives/collections/reorderable-list.tsx": [
    "after:outline",
    "after:outline-fg/10",
    "forced-colors:after:outline-line",
    "is-dragging:after:outline-fg/40",
    "is-dragging:after:outline-dashed",
  ],
  "apps/admin/src/components/shell/ui/nav/nav-item-style.ts": [
    "after:outline",
    "after:outline-fg/10",
    "forced-colors:after:outline-line",
  ],
  "apps/admin/src/features/images/ui/upload/image-carousel.tsx": [
    "outline-2",
    "outline-offset-2",
    "outline-accent",
  ],
  "apps/admin/src/features/images/ui/viewer/side-link.tsx": [
    "outline",
    "outline-fg/20",
  ],
  "packages/ui/src/specimens/color-specimen.tsx": [
    "outline",
    "-outline-offset-1",
    "outline-fg/10",
  ],
};

/** 枠を描く class を、用途の決まった部品と状態に限る検査。 */
export const borderRestriction = (allowed: readonly string[] = []) => ({
  pattern: `^(?!(?:${allowed.join("|")})$)(?:[^:]+:)*(?:border(?!(?:-spacing(?:-|$)|-collapse$|-separate$))|divide|drop-target|-?outline(?!-hidden$|-none$))(?:-|$)`,
  message:
    "線は、写真や色の面と色が喧嘩しないように描きます。領域の区切りは separator-t・separator-b・separator-s・separator-e、浮いた面の縁は edge-outer を使います。border と outline の class を書けるのは、許可した部品だけです(packages/ui/DECISIONS.md の「枠と面の境界」)。",
});
