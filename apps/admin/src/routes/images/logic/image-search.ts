import { tagId } from "@analemma/contract";

import { normalizeImageFilter } from "@/components/images/filters/logic/image-filter";
import type { ImageListOptions } from "@/queries/images-query";

/** URL のタグと並び順を一覧・前後移動で共有する条件に揃える。 */
export const imageSearch = (
  search: Partial<Record<"tags" | "order" | "match", unknown>>,
): ImageListOptions => {
  const source = Array.isArray(search.tags) ? search.tags : [search.tags];

  const ids = source.flatMap((value: unknown) => {
    const id = tagId.safeParse(value);
    return id.success ? [id.data] : [];
  });

  return normalizeImageFilter({
    tags: search.tags === "untagged" ? "untagged" : ids,
    ...(search.match === "all" && { match: "all" }),
    ...(search.order === "taken" && { order: "taken" }),
  });
};
