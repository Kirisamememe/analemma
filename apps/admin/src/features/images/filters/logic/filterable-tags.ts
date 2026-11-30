import type { ImageTag } from "@/queries/image-tags-query";

/** 画像の一覧の絞り込みに出すタグ。 */
export const filterableTags = (
  tags: readonly ImageTag[],
  selected: readonly string[],
): readonly ImageTag[] =>
  tags.filter(({ id, imageCount }) => imageCount > 0 || selected.includes(id));
