import type { ImageTag } from "@/queries/image-tags-query";

const isUsed = ({ imageCount }: ImageTag): boolean => imageCount > 0;

/** 画像の一覧の絞り込みに出すタグ。 */
export const filterableTags = (
  tags: readonly ImageTag[],
  selected: readonly string[],
): readonly ImageTag[] =>
  tags.filter((tag) => isUsed(tag) || selected.includes(tag.id));

/** 選択を外すと、絞り込みに出なくなるタグの ID。 */
export const vanishingTagIds = (
  tags: readonly ImageTag[],
  selected: readonly string[],
): ReadonlySet<string> =>
  new Set(
    tags
      .filter((tag) => !isUsed(tag) && selected.includes(tag.id))
      .map(({ id }) => id),
  );
