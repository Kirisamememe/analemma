import type { Extent } from "./rows";

/** 操作しているエディタで測った、行の位置。 */
export type DriverRow = {
  /** 操作しているエディタの、画面での縦の範囲。 */
  readonly driver: Extent;
  /** そろえる側のエディタの、画面での縦の範囲。 */
  readonly follower: Extent;
  /** 行の、画面での縦の中心。 */
  readonly center: number;
};

/** そろえる側のエディタで測った、行の位置。 */
export type FollowerRow = {
  /** 行の、画面での縦の中心。 */
  readonly center: number;
  /** 画像と一緒に描いた行の、画面での縦の範囲。 */
  readonly figure: Extent | undefined;
};

/** 高さの差が無いとみなす、差の上限。 */
export const TOLERANCE = 1;

const heightOf = ({ bottom, top }: Extent): number => bottom - top;

const isBeside = (left: Extent, right: Extent): boolean =>
  left.top < right.bottom && right.top < left.bottom;

/** そろえる側で、行の縦の中心を置く、画面での位置を返す。 */
export const wantedCenter = ({ center, driver, follower }: DriverRow): number =>
  center + (isBeside(driver, follower) ? 0 : follower.top - driver.top);

/** そろえる側を、スクロールする量を返す。 */
export const followerGap = (
  row: DriverRow,
  { center, figure }: FollowerRow,
): number => {
  const { driver, follower } = row;

  if (row.center < driver.top || row.center > driver.bottom) {
    return 0;
  }

  const gap = center - wantedCenter(row);

  return figure === undefined || heightOf(figure) >= heightOf(follower)
    ? gap
    : Math.min(gap, figure.top - follower.top);
};

/** そろえ直すたびに差が縮んでいて、まだ続けるかを返す。 */
export const isClosing = (distance: number, before: number): boolean =>
  distance > TOLERANCE && distance < before;
