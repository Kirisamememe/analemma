import { imageId } from "@analemma/contract";

import { useAppContext } from "@/api/app-context";
import { useApiCache, useApiQuery } from "@/api/server-state/server-state";
import { useApiPolling } from "@/api/server-state/use-api-polling";
import {
  type BodyImageStates,
  CONVERSION_POLL_MS,
} from "@/features/articles/body-images/logic/body-image";
import { toBodyImageMap } from "@/features/articles/preview/logic/body-image-map";
import {
  type AdminImage,
  imagesByIdQueryKey,
  isConverting,
  loadImagesById,
} from "@/queries/image-query";

/** 本文の画像を描くときに使うもの。 */
type BodyImagesOptions = {
  /** 画像を出せない間に、代わりに描く絵。 */
  readonly states: BodyImageStates;
  /** 変換中の画像を取り直す間隔(ms)。 */
  readonly pollMs?: number;
};

/** 本文が使っている画像を、公開していない画像も含めてまとめて読み、変換中の画像は変換を終えるまで取り直す。 */
export const useBodyImages = (
  ids: readonly string[],
  { states, pollMs = CONVERSION_POLL_MS }: BodyImagesOptions,
) => {
  const { api } = useAppContext();
  const { update } = useApiCache();
  const valid = ids.filter((id) => imageId.safeParse(id).success);
  const key = imagesByIdQueryKey(valid);

  const query = useApiQuery({
    key,
    load: valid.length === 0 ? undefined : () => loadImagesById(api, valid), // 画像の無い本文では読まない
  });

  const loaded = query._tag === "Loaded" ? query.data : undefined;

  const converting = (loaded ?? []).flatMap((image) =>
    isConverting(image) ? [image.id] : [],
  );

  useApiPolling<AdminImage[]>({
    key: [...imagesByIdQueryKey(converting), "conversion"],
    seed: [], // 読み終えた直後には取り直さない
    every: () => (converting.length === 0 ? false : pollMs),
    load:
      converting.length === 0
        ? undefined
        : async () => {
            const polled = await loadImagesById(api, converting);
            const byId = new Map(polled.map((image) => [image.id, image]));

            await update<AdminImage[]>(key, (current) =>
              current.map((image) => byId.get(image.id) ?? image),
            );

            return polled;
          },
  });

  return { query, images: toBodyImageMap({ ids, loaded, states }) };
};
