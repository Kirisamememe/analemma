import type { TagMaterial } from "@analemma/contract";

import { useAppContext } from "@/api/app-context";
import { useApiQuery } from "@/api/server-state/server-state";
import { loadTags, tagsKey } from "@/queries/tags-query";

/** すべてのタグを、素材に付けた件数の多い順に読む。 */
export const useTags = (material: TagMaterial) => {
  const { api } = useAppContext();

  return useApiQuery({
    key: tagsKey(material),
    load: () => loadTags(api, material),
  });
};
