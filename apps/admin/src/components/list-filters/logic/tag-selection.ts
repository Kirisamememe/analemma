import type { TagFilter } from "@analemma/contract";

/** contract が受け付ける、選んでいるタグの形。 */
type ContractTagSelection = NonNullable<TagFilter["tags"]>;

/** 一覧で選んでいるタグ(contract の `tags` と同じ形)。 */
export type TagSelection =
  | Exclude<ContractTagSelection, string[]>
  | readonly string[]
  | undefined;

/** 押すたびに選択と解除を切り替える、タグ無しか1つのタグ。 */
export type TagCondition =
  | {
      /** どの条件か。 */
      readonly _tag: "Untagged";
    }
  | {
      /** どの条件か。 */
      readonly _tag: "Tag";
      /** タグの ID。 */
      readonly id: string;
    };

/** タグの列に並べる、先頭の「すべて」を含めた条件。 */
export type ChipCondition =
  | {
      /** どの条件か。 */
      readonly _tag: "All";
    }
  | TagCondition;

/** 選んでいるタグの ID。 */
export const selectedTagIds = (tags: TagSelection): readonly string[] =>
  tags === undefined || tags === "untagged" ? [] : tags;

/** その条件を選んでいるか。 */
export const isSelected = (
  tags: TagSelection,
  condition: ChipCondition,
): boolean => {
  if (condition._tag === "All") return tags === undefined;

  if (condition._tag === "Untagged") return tags === "untagged";

  return selectedTagIds(tags).includes(condition.id);
};

/** 条件を1つ選び直した後のタグ。 */
export const toggleTag = (
  tags: TagSelection,
  condition: TagCondition,
): ContractTagSelection => {
  if (condition._tag === "Untagged") {
    return tags === "untagged" ? [] : "untagged";
  }

  const ids = selectedTagIds(tags);

  return ids.includes(condition.id)
    ? ids.filter((id) => id !== condition.id)
    : [...ids, condition.id];
};

/** React の key に使う、条件ごとに重ならない文字列。 */
export const conditionKey = (condition: ChipCondition): string =>
  condition._tag === "Tag" ? `Tag:${condition.id}` : condition._tag;
