import { imageId } from "@analemma/contract";

import { useAppContext } from "@/api/app-context";
import { useApiQuery } from "@/api/server-state/server-state";
import type { BodyImageStates } from "@/features/articles/body-images/logic/body-image";
import { toBodyImageMap } from "@/features/articles/preview/logic/body-image-map";
import { imagesByIdQueryKey, loadImagesById } from "@/queries/image-query";

/** 本文が使っている画像を、公開していない画像も含めてまとめて読む。 */
export const useBodyImages = (
  ids: readonly string[],
  states: BodyImageStates,
) => {
  const { api } = useAppContext();
  const valid = ids.filter((id) => imageId.safeParse(id).success);

  const query = useApiQuery({
    key: imagesByIdQueryKey(valid),
    load: valid.length === 0 ? undefined : () => loadImagesById(api, valid), // 画像の無い本文では読まない
  });

  const loaded = query._tag === "Loaded" ? query.data : undefined;

  return { query, images: toBodyImageMap({ ids, loaded, states }) };
};
