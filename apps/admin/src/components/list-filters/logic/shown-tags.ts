/** 一覧の絞り込みに出すタグ。 */
type CountedTag = {
  /** タグの ID。 */
  id: string;
  /** タグが付いている件数。 */
  count: number;
};

const isUsed = ({ count }: CountedTag): boolean => count > 0;

/** 一覧の絞り込みに出すタグ。 */
export const shownTags = <Tag extends CountedTag>(
  tags: readonly Tag[],
  selected: readonly string[],
): readonly Tag[] =>
  tags.filter((tag) => isUsed(tag) || selected.includes(tag.id));

/** 選択を外すと、絞り込みに出なくなるタグの ID。 */
export const vanishingTagIds = (
  tags: readonly CountedTag[],
  selected: readonly string[],
): ReadonlySet<string> =>
  new Set(
    tags
      .filter((tag) => !isUsed(tag) && selected.includes(tag.id))
      .map(({ id }) => id),
  );
