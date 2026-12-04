/** 絞り込みに使う状態を正規化する。 */
export const normalizeStatuses = <Status extends string>(
  statuses: readonly Status[] | undefined,
): Status[] | undefined =>
  statuses === undefined || statuses.length === 0
    ? undefined
    : [...new Set(statuses)].toSorted();

/** 正規化した状態の並びが同じか。 */
export const sameNormalizedStatuses = <Status extends string>(
  left: readonly Status[] | undefined,
  right: readonly Status[] | undefined,
): boolean =>
  left === right ||
  (left !== undefined &&
    right !== undefined &&
    left.length === right.length &&
    left.every((status, index) => status === right[index]));
