import type { Tag } from "@/queries/tags-query";

const isUsed = ({ imageCount }: Tag): boolean => imageCount > 0;

/** 画像の一覧の絞り込みに出すタグ。 */
export const filterableTags = (
  tags: readonly Tag[],
  selected: readonly string[],
): readonly Tag[] =>
  tags.filter((tag) => isUsed(tag) || selected.includes(tag.id));

/** 選択を外すと、絞り込みに出なくなるタグの ID。 */
export const vanishingTagIds = (
  tags: readonly Tag[],
  selected: readonly string[],
): ReadonlySet<string> =>
  new Set(
    tags
      .filter((tag) => !isUsed(tag) && selected.includes(tag.id))
      .map(({ id }) => id),
  );
