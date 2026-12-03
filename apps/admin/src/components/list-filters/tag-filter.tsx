import type { ReactNode, RefObject } from "react";

import { FilterChip } from "./filter-chip";
import { type FilterChoice, FilterPicker } from "./filter-picker";
import { shownTags, vanishingTagIds } from "./logic/shown-tags";
import { selectedTagIds, type TagSelection } from "./logic/tag-selection";
import { TagRail } from "./ui/tag-rail";

import { useTranslate } from "@/i18n/use-translate";

/** 絞り込みに出すタグと、そのタグが付いている件数。 */
export type CountedTag = {
  /** タグの ID。 */
  id: string;
  /** タグの名前。 */
  name: string;
  /** 固定タグか。 */
  pinned: boolean;
  /** タグが付いている件数。 */
  count: number;
};

type Props = {
  /** server が返す順のタグ。 */
  tags: readonly CountedTag[];
  /** 選んでいるタグ。 */
  selected: TagSelection;
  /** タグで絞り込まないときの件数。 */
  total: number;
  /** タグの付いていない件数。 */
  untagged: number;
  /** 単位を含む件数の文言。 */
  countLabel: (count: number) => string;
  /** タグを1つ選び直す操作。 */
  onPick: (id: string) => void;
  /** タグの絞り込みを解除する操作。 */
  onClear: () => void;
  /** 解除の後に focus を戻すボタン。 */
  allRef: RefObject<HTMLButtonElement | null>;
};

/** 一覧の上で、タグを選んで絞り込む一行。 */
export const TagFilter = ({
  tags,
  selected,
  total,
  untagged,
  countLabel,
  onPick,
  onClear,
  allRef,
}: Props): ReactNode => {
  const t = useTranslate();

  const picked =
    selected === "untagged" ? ["untagged"] : selectedTagIds(selected);

  const untaggedTag = {
    id: "untagged",
    name: t("listFilter.untagged"),
    pinned: false,
    count: untagged,
  };

  const shown = shownTags([untaggedTag, ...tags], picked);
  const vanishing = vanishingTagIds(shown, picked);
  const tagCount = shown.filter(({ id }) => id !== "untagged").length;

  const pickVanishing = (id: string) => {
    onPick(id);
    allRef.current?.focus();
  };

  const pickerOf = (id: string) => {
    if (id === "all") return onClear;

    return vanishing.has(id) ? pickVanishing : onPick;
  };

  const choices: FilterChoice[] = shown.map(({ id, name, pinned, count }) => ({
    id,
    name,
    pinned,
    count,
    selected: picked.includes(id),
  }));

  const chips = [
    {
      id: "all",
      name: t("listFilter.all"),
      pinned: false,
      count: total,
      selected: selected === undefined,
    },
    ...choices,
  ];

  return (
    <TagRail
      title={t("listFilter.tags")}
      moreLabel={t("listFilter.moreTags")}
      expandLabel={t("listFilter.expandTags")}
      collapseLabel={t("listFilter.collapseTags")}
      options={
        <FilterPicker
          choices={choices}
          searchable={tagCount >= 7}
          countLabel={countLabel}
          onPick={onPick}
        />
      }
      chips={chips.map((chip) => (
        <FilterChip
          key={chip.id}
          id={chip.id}
          name={chip.name}
          pinned={chip.pinned}
          count={chip.count}
          description={countLabel(chip.count)}
          selected={chip.selected}
          ref={chip.id === "all" ? allRef : null}
          onPick={pickerOf(chip.id)}
        />
      ))}
    />
  );
};
