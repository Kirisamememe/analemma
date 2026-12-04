import { tv } from "@analemma/ui/tv";

/** 入れ子のまとまりと階層線で共有する寸法と余白の class。 */
export const nestGeometry = tv({
  slots: {
    markerSize: "size-7 @max-3xs/nested-form:size-5",
    columnGap: "gap-1 @max-3xs/nested-form:gap-0.5",
    indentColumn: "w-7 shrink-0 @max-3xs/nested-form:w-3",
    itemInset: "ps-3 @max-3xs/nested-form:ps-1",
    itemBar: "gap-2 ps-3 @max-3xs/nested-form:gap-1 @max-3xs/nested-form:ps-1",
    fieldDot: "-inset-e-1.75 -bottom-1.25 size-2 @max-3xs/nested-form:hidden",
  },
})();

/** 追加ボタンの行にそろえる余白を含む、枝の行の class。 */
export const nestBranch = tv({
  base: "relative",
  variants: { add: { true: "flex ps-3 @max-3xs/nested-form:ps-1" } },
});

/** 入れ子の階層線の位置と寸法の class。 */
export const nestLineGeometry = tv({
  base: ["-inset-s-4.75", "@max-3xs/nested-form:-inset-s-nested-branch"],
  variants: {
    shape: {
      gapUnderGroup: "h-6",
      gapUnderRepeat: "h-8",
      through: "",
      lead: "",
      elbowToField: "h-3 w-2 @max-3xs/nested-form:w-1",
      elbowToHeading: [
        "w-4.75 @max-3xs/nested-form:w-nested-branch",
        "h-3.75 @max-3xs/nested-form:h-nested-heading",
      ],
      elbowToItem: [
        "w-4.75 @max-3xs/nested-form:w-nested-branch",
        "h-5.25 @max-3xs/nested-form:h-nested-item",
      ],
      elbowToAdd: "w-7.75 @max-3xs/nested-form:w-nested-add",
    },
  },
});
