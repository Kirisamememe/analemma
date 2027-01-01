import { shownTags } from "./shown-tags";
import {
  type ChipCondition,
  isSelected,
  type TagCondition,
  type TagSelection,
} from "./tag-selection";

import { sortTags } from "@/components/tags/logic/sort-tags";
import type { Tag } from "@/queries/tags-query";

/** 絞り込みに出すタグと、そのタグが付いている件数。 */
export type CountedTag = {
  /** タグの ID。 */
  readonly id: string;
  /** タグの名前。 */
  readonly name: string;
  /** 固定タグか。 */
  readonly pinned: boolean;
  /** タグが付いている件数。 */
  readonly count: number;
};

/** タグに件数を添え、固定タグを先に、普通のタグを件数の多い順に並べる。 */
export const countTags = (
  tags: readonly Pick<Tag, "id" | "name" | "pinned">[],
  counts: ReadonlyMap<string, number>,
): CountedTag[] =>
  sortTags(
    tags.map(({ id, name, pinned }) => ({
      id,
      name,
      pinned,
      count: counts.get(id) ?? 0,
    })),
    ({ count }) => count,
  );

/** チップと Popover の候補が共有する、絞り込みの選択肢。 */
export type FilterChoice<Condition extends ChipCondition = TagCondition> = {
  /** 選ぶ条件。 */
  readonly condition: Condition;
  /** 画面に出す名前。 */
  readonly name: string;
  /** この条件に当たる件数。 */
  readonly count: number;
  /** この条件を選んでいるか。 */
  readonly selected: boolean;
  /** 固定タグか。 */
  readonly pinned: boolean;
};

/** 選択状態(`selected`)をまだ持たない、条件付きの選択肢。 */
type ConditionedChoice = Omit<FilterChoice, "selected">;

/** タグ無しを選ぶ条件。 */
export const UNTAGGED: TagCondition = { _tag: "Untagged" };

/** 並べたタグに、そのタグを選ぶ条件を添える。 */
export const tagConditions = (
  tags: readonly CountedTag[],
): readonly ConditionedChoice[] =>
  tags.map(({ id, name, pinned, count }) => ({
    condition: { _tag: "Tag", id },
    name,
    pinned,
    count,
  }));

/** 候補を作る元。 */
type ChoiceSource = {
  /** 条件を添えた、並べたタグ。 */
  tags: readonly ConditionedChoice[];
  /** タグ無しの名前と件数。 */
  untagged: Pick<CountedTag, "name" | "count">;
  /** 選んでいるタグ。 */
  selected: TagSelection;
};

/** タグ無しに続けて、件数が1件以上のタグと、選んでいるタグを並べる。 */
export const tagChoices = ({
  tags,
  untagged,
  selected,
}: ChoiceSource): readonly FilterChoice[] => [
  {
    ...untagged,
    condition: UNTAGGED,
    pinned: false,
    selected: isSelected(selected, UNTAGGED),
  },
  ...shownTags(
    tags.map(({ condition, name, pinned, count }) => ({
      condition,
      name,
      pinned,
      count,
      selected: isSelected(selected, condition),
    })),
  ),
];
