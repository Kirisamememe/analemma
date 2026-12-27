import { tagId, type TagFilter } from "@analemma/contract";

/** 一覧の URL の、まだ検査していない条件。 */
export type ListSearch = Partial<
  Record<"match" | "order" | "statuses" | "tags", unknown>
>;

/** 一覧の URL から読んだ条件。 */
type ListConditions<Status> = TagFilter & {
  /** 選んだ状態。 */
  statuses: Status[];
};

const itemsOf = (value: unknown): unknown[] =>
  Array.isArray(value) ? value : [value];

/** 一覧の URL から、正しいタグ・一致条件・状態だけを読む。 */
export const readListSearch = <Status extends string>(
  { match, statuses, tags }: ListSearch,
  options: readonly Status[],
): ListConditions<Status> => {
  const ids = itemsOf(tags).flatMap((value) => {
    const id = tagId.safeParse(value);

    return id.success ? [id.data] : [];
  });

  return {
    statuses: itemsOf(statuses).flatMap((value) =>
      options.filter((option) => option === value),
    ),
    tags: tags === "untagged" ? "untagged" : ids,
    ...(match === "all" && { match: "all" }),
  };
};
