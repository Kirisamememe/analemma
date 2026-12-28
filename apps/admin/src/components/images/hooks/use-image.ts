import { useAppContext } from "@/api/app-context";
import { useApiCache, useApiQuery } from "@/api/server-state/server-state";
import { imageQueryKey, loadImage } from "@/queries/image-query";
import { syncImageLists } from "@/queries/images-query";

/** 画像の取得の、失敗したときの扱い。 */
type ImageQueryOptions = {
  /** 取り直しに失敗したときも、取得済みの内容を返すか。 */
  readonly keepsDataOnRefreshError?: boolean;
};

/** ID で画像を取得する。 */
export const useImage = (
  id: string | null,
  { keepsDataOnRefreshError = false }: ImageQueryOptions = {},
) => {
  const { api } = useAppContext();
  const cache = useApiCache();

  return useApiQuery({
    key: imageQueryKey(id),
    load:
      id === null
        ? undefined
        : async () => {
            const loaded = await loadImage(api, id);

            await syncImageLists(cache, { id, loaded });

            return loaded;
          },
    keepsDataOnRefreshError,
  });
};
