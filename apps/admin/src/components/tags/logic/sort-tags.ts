import type { Tag } from "@/queries/tags-query";

/** 固定タグは元の順のまま前に、普通のタグは件数の多い順(同数は ID の昇順)に並べる。 */
export const sortTags = <Item extends Pick<Tag, "id" | "pinned">>(
  tags: readonly Item[],
  countOf: (tag: Item) => number,
): Item[] => [
  ...tags.filter(({ pinned }) => pinned),
  ...tags
    .filter(({ pinned }) => !pinned)
    .toSorted(
      (left, right) =>
        countOf(right) - countOf(left) || (left.id < right.id ? -1 : 1),
    ),
];
