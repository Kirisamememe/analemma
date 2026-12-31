/** 入れ子のまとまりに引く線の形。 */
export type NestShape =
  | "gapBeforeChild"
  | "gapAfterItem"
  | "through"
  | "lead"
  | "elbowToField"
  | "elbowToHeading"
  | "elbowToItem"
  | "elbowToAdd";

/** 線を引く区間(子要素1つ分の範囲)の、親と、枝をつなぐ先。 */
type BranchPlace = {
  /** 線を引く親のまとまり。 */
  readonly parent: "group" | "repeat";
  /** 枝をつなぐ先。 */
  readonly target: "field" | "heading" | "item" | "add" | undefined;
  /** 親の見出しのすぐ下の子か。 */
  readonly isFirst: boolean;
  /** 親の最後の子か。 */
  readonly isLast: boolean;
};

/** 1つの区間に引く線の形。 */
type BranchLines = {
  /** 上の区間との隙間を通す線。 */
  readonly gap: NestShape;
  /** 中身の横に、上から重ねる線。 */
  readonly beside: readonly NestShape[];
};

/** 1つの区間に引く線の形を、親と、枝をつなぐ先と、子の並びの中の位置から決める。 */
export const branchLines = ({
  parent,
  target,
  isFirst,
  isLast,
}: BranchPlace): BranchLines => ({
  gap: parent === "group" || isFirst ? "gapBeforeChild" : "gapAfterItem",
  beside: [
    ...(!isLast || target === undefined ? (["through"] as const) : []),
    ...(target === "field" ? (["elbowToField"] as const) : []),
    ...(target === "item" ? (["elbowToItem"] as const) : []),
    ...(target === "add" ? (["elbowToAdd"] as const) : []),
  ],
});
