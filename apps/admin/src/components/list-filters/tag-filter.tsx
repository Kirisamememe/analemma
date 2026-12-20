import { type ReactNode, type RefObject, useMemo } from "react";

import { FilterChip } from "./filter-chip";
import { FilterPicker } from "./filter-picker";
import { isVanishing } from "./logic/shown-tags";
import {
  type CountedTag,
  type FilterChoice,
  tagChoices,
  tagConditions,
} from "./logic/tag-choices";
import {
  type ChipCondition,
  conditionKey,
  isSelected,
  type TagCondition,
  type TagSelection,
} from "./logic/tag-selection";
import { TagRail } from "./ui/tag-rail/tag-rail";

import { useTranslate } from "@/i18n/use-translate";

const ALL: ChipCondition = { _tag: "All" };

const vanishes = (chip: FilterChoice<ChipCondition>): boolean =>
  chip.condition._tag === "Tag" && isVanishing(chip);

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
  /** タグ無しか、タグを1つ選び直す操作。 */
  onPick: (condition: TagCondition) => void;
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

  const pick = (condition: ChipCondition) => {
    if (condition._tag === "All") onClear();
    else onPick(condition);
  };

  const pickVanishing = (condition: ChipCondition) => {
    pick(condition);
    allRef.current?.focus();
  };

  const conditioned = useMemo(() => tagConditions(tags), [tags]);

  const choices = tagChoices({
    tags: conditioned,
    untagged: { name: t("listFilter.untagged"), count: untagged },
    selected,
  });

  const tagCount = choices.filter(
    ({ condition }) => condition._tag === "Tag",
  ).length;

  const all: FilterChoice<ChipCondition> = {
    condition: ALL,
    name: t("listFilter.all"),
    pinned: false,
    count: total,
    selected: isSelected(selected, ALL),
  };

  const chips = [all, ...choices];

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
          key={conditionKey(chip.condition)}
          condition={chip.condition}
          name={chip.name}
          pinned={chip.pinned}
          count={chip.count}
          selected={chip.selected}
          description={countLabel(chip.count)}
          ref={chip.condition._tag === "All" ? allRef : null}
          onPick={vanishes(chip) ? pickVanishing : pick}
        />
      ))}
    />
  );
};
