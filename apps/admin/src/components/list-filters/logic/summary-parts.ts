import type { FilterSummaryItem } from "../ui/filter-popover/filter-summary";

const partsOf = (items: readonly FilterSummaryItem[]) =>
  items.flatMap((item, index) => {
    const part = { key: `item:${item.id}`, item };

    return index === items.length - 1
      ? [part]
      : [part, { key: `rule:${item.id}`, item: undefined }];
  });

/** 入れ替えの間に並べる項目と区切り線。 */
export const summaryParts = (
  previous: readonly FilterSummaryItem[],
  items: readonly FilterSummaryItem[],
) => {
  const before = partsOf(previous);
  const after = partsOf(items);

  const parts = after.map((part) => ({
    ...part,
    entering: !before.some(({ key }) => key === part.key),
    exiting: false,
  }));

  for (const [index, part] of before.entries()) {
    if (!after.some(({ key }) => key === part.key)) {
      parts.splice(index, 0, { ...part, entering: false, exiting: true });
    }
  }

  return parts;
};
