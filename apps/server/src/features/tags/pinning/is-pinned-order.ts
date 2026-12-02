/** 並べ直す ID の並びが、今の固定タグの ID を1回ずつ含むか。 */
export const isPinnedOrder = (
  pinned: readonly string[],
  requested: readonly string[],
): boolean => {
  const ids = new Set(requested.map((id) => id.toLowerCase()));

  return (
    requested.length === pinned.length &&
    ids.size === pinned.length &&
    pinned.every((id) => ids.has(id.toLowerCase()))
  );
};
