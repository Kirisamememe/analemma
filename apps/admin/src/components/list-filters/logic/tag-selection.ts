/** 一覧で選んでいるタグ。 */
export type TagSelection = readonly string[] | "untagged" | undefined;

/** 選んでいるタグの ID。 */
export const selectedTagIds = (tags: TagSelection): readonly string[] =>
  tags === undefined || tags === "untagged" ? [] : tags;

/** タグを1つ選び直した後のタグ。 */
export const toggleTag = (
  tags: TagSelection,
  id: string,
): string[] | "untagged" => {
  if (id === "untagged") return tags === "untagged" ? [] : "untagged";

  const ids = selectedTagIds(tags);

  return ids.includes(id) ? ids.filter((tag) => tag !== id) : [...ids, id];
};
