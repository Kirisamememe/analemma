import type { AttachedTag } from "@/queries/tags-query";

/** 1件の付け外し。 */
type TagChange = {
  /** 付けるか外すタグ。 */
  readonly tag: AttachedTag;
  /** タグを付けるか。 */
  readonly assigned: boolean;
};

/** 記事に付いているタグに、1件の付け外しを反映する。 */
export const changeAttachedTags = (
  tags: readonly AttachedTag[],
  { tag, assigned }: TagChange,
): AttachedTag[] => {
  const kept = tags.filter(({ id }) => id !== tag.id);

  return assigned ? [...kept, tag] : kept;
};
