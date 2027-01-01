import { tv } from "@analemma/ui/tv";

/** 文字の役割ごとの、スケールの値の組と太さ。 */
export const typography = tv({
  variants: {
    role: {
      body: "text-sm/xl font-normal",
      "body-long": "text-sm/2xl font-normal",
      count: "text-2xs/base font-normal",
      caption: "text-xs/lg font-normal",
      "caption-bold": "text-xs/lg font-bold",
      label: "text-sm/xl font-semibold",
      section: "text-base/2xl font-semibold",
      dialog: "text-lg/2xl font-bold",
      page: "text-xl/3xl font-bold",
      "page-header": "text-2xl/3xl font-bold",
      display: "text-3xl/5xl font-bold",
    },
    numeric: { true: "font-numeric" },
  },
});

/** 文字の役割。 */
export type TypographyRole = keyof typeof typography.variants.role;
