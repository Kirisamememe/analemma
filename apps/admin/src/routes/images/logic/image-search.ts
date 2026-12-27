import { imageListStatus } from "@analemma/contract";

import { normalizeImageFilter } from "@/components/images/filters/logic/image-filter";
import type { ImageListOptions } from "@/queries/images-query";
import { type ListSearch, readListSearch } from "@/routes/logic/list-search";

/** URL のタグ・状態・並び順を一覧・前後移動で共有する条件に揃える。 */
export const imageSearch = (search: ListSearch): ImageListOptions =>
  normalizeImageFilter({
    ...readListSearch(search, imageListStatus.options),
    ...(search.order === "taken" && { order: "taken" }),
  });
