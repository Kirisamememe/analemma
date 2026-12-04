import type { TagFilter } from "@analemma/contract";

/** タグと一致条件を正規化する。 */
export const normalizeTagFilter = ({ tags, match }: TagFilter): TagFilter => {
  if (tags === "untagged") return { tags };

  const ids = [...new Set(tags?.map((id) => id.toLowerCase()))].toSorted();

  return {
    ...(ids.length > 0 && { tags: ids }),
    ...(match === "all" && { match }),
  };
};

/** 正規化したタグと一致条件が同じか。 */
export const sameNormalizedTagFilter = (
  left: TagFilter,
  right: TagFilter,
): boolean => {
  if (left.match !== right.match) return false;

  const leftTags = left.tags;
  const rightTags = right.tags;

  return (
    leftTags === rightTags ||
    (Array.isArray(leftTags) &&
      Array.isArray(rightTags) &&
      leftTags.length === rightTags.length &&
      leftTags.every((id, index) => id === rightTags[index]))
  );
};
