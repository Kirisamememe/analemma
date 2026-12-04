import type { FilterSummaryItem } from "../ui/filter-popover/filter-summary";

const partsOf = (items: readonly FilterSummaryItem[]) =>
  items.flatMap((item, index) => {
    const part = { key: `item:${item.id}`, item };

    return index === items.length - 1
      ? [part]
      : [part, { key: `rule:${item.id}`, item: undefined }];
  });

/** 入れ替えの間に並べる条件と区切り線。 */
export const summaryParts = (
  previous: readonly FilterSummaryItem[],
  items: readonly FilterSummaryItem[],
) => {
  const before = partsOf(previous);
  const after = partsOf(items);

  const parts = after.map((part) => ({
    key: part.key,
    item: part.item,
    entering: !before.some(({ key }) => key === part.key),
    exiting: false,
  }));

  let position = 0;

  for (const part of before) {
    const index = parts.findIndex(({ key }) => key === part.key);

    if (index === -1) {
      parts.splice(position, 0, { ...part, entering: false, exiting: true });
      position += 1;
    } else position = index + 1;
  }

  return parts;
};
