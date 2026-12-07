import { tv } from "@analemma/ui/tv";

/** 入れ子のまとまりと階層線で共有する寸法と余白の class。 */
export const nestGeometry = tv({
  slots: {
    markerSize: "size-7",
    columnGap: "gap-1",
    indentColumn: "w-7 shrink-0",
    itemInset: "ps-3",
    itemBar: "gap-2 ps-3",
    fieldDot: "-inset-e-1.75 -bottom-1.25 size-2",
  },
})();

/** 入れ子の階層線の位置と寸法の class。 */
export const nestLineGeometry = tv({
  base: "-inset-s-4.75",
  variants: {
    shape: {
      gapUnderGroup: "h-6",
      gapUnderRepeat: "h-8",
      through: "",
      lead: "",
      elbowToField: "h-3 w-2",
      elbowToHeading: "h-3.75 w-4.75",
      elbowToItem: "h-5.25 w-4.75",
      elbowToAdd: "w-7.75",
    },
  },
});
