import { imageTagId } from "@analemma/contract";

import type { ImageListOptions } from "@/queries/images-query";

/** URL のタグと並び順を一覧・前後移動で共有する条件に揃える。 */
export const imageSearch = (
  search: Partial<Record<"tags" | "order" | "match", unknown>>,
): ImageListOptions => {
  const source = Array.isArray(search.tags) ? search.tags : [search.tags];

  const ids = source.flatMap((value: unknown) => {
    const id = imageTagId.safeParse(value);
    return id.success ? [id.data.toLowerCase()] : [];
  });

  const unique = [...new Set(ids)].toSorted();
  const tags = search.tags === "untagged" ? "untagged" : unique;

  return {
    ...(tags.length > 0 && { tags }),
    ...(tags !== "untagged" && search.match === "all" && { match: "all" }),
    ...(search.order === "title" && { order: "title" }),
  };
};
