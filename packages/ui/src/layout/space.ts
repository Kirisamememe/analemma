import { tv } from "@analemma/ui/tv";

const gapStyles = tv({
  variants: {
    gap: {
      0: "gap-0",
      0.5: "gap-0.5",
      1: "gap-1",
      1.5: "gap-1.5",
      2: "gap-2",
      3: "gap-3",
      4: "gap-4",
      6: "gap-6",
      8: "gap-8",
      12: "gap-12",
    },
    gapX: {
      0: "gap-x-0",
      0.5: "gap-x-0.5",
      1: "gap-x-1",
      1.5: "gap-x-1.5",
      2: "gap-x-2",
      3: "gap-x-3",
      4: "gap-x-4",
      6: "gap-x-6",
      8: "gap-x-8",
      12: "gap-x-12",
    },
    gapY: {
      0: "gap-y-0",
      0.5: "gap-y-0.5",
      1: "gap-y-1",
      1.5: "gap-y-1.5",
      2: "gap-y-2",
      3: "gap-y-3",
      4: "gap-y-4",
      6: "gap-y-6",
      8: "gap-y-8",
      12: "gap-y-12",
    },
  },
});

/** 部品の間の空きの目盛り(gap の値)。 */
export type Space = keyof typeof gapStyles.variants.gap;

/** 縦横共通の gap の variant 定義。 */
export const GAP_VARIANTS = gapStyles.variants.gap;

/** 横方向の gap の variant 定義。 */
export const GAP_X_VARIANTS = gapStyles.variants.gapX satisfies Record<
  Space,
  string
>;

/** 縦方向の gap の variant 定義。 */
export const GAP_Y_VARIANTS = gapStyles.variants.gapY satisfies Record<
  Space,
  string
>;
