import { imageListStatus, tagId } from "@analemma/contract";

import { normalizeImageFilter } from "@/components/images/filters/logic/image-filter";
import type { ImageListOptions } from "@/queries/images-query";

/** URL のタグ・状態・並び順を一覧・前後移動で共有する条件に揃える。 */
export const imageSearch = (
  search: Partial<Record<"tags" | "order" | "match" | "statuses", unknown>>,
): ImageListOptions => {
  const source = Array.isArray(search.tags) ? search.tags : [search.tags];

  const ids = source.flatMap((value: unknown) => {
    const id = tagId.safeParse(value);
    return id.success ? [id.data] : [];
  });

  const statuses = Array.isArray(search.statuses)
    ? search.statuses
    : [search.statuses];

  return normalizeImageFilter({
    statuses: statuses.flatMap((value: unknown) => {
      const status = imageListStatus.safeParse(value);
      return status.success ? [status.data] : [];
    }),
    tags: search.tags === "untagged" ? "untagged" : ids,
    ...(search.match === "all" && { match: "all" }),
    ...(search.order === "taken" && { order: "taken" }),
  });
};
