import { diffArrays } from "diff";

/** 並べ替えの前後の並び。 */
type Order = {
  /** 前の並び。 */
  readonly before: readonly string[];
  /** 後の並び。 */
  readonly after: readonly string[];
};

/** 並べ替えで動かした要素を、できるだけ少なく選ぶ。 */
export const findMoved = ({ before, after }: Order): readonly string[] =>
  diffArrays([...before], [...after])
    .filter(({ added }) => added)
    .flatMap(({ value }) => value);
