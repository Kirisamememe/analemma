import { mergeImageChange } from "../logic/merge-image-change";
import { IMAGE_NEIGHBORS_QUERY_KEY } from "../queries/image-neighbors-query";

import { useApiCache } from "@/api/server-state/server-state";
import { removeImageFromLists } from "@/features/images/queries/image-changes";
import {
  ARTICLES_QUERY_KEY,
  DRAFTS_QUERY_KEY,
} from "@/queries/article-list-keys";
import { IMAGE_COUNTS_KEY } from "@/queries/image-counts-query";
import {
  type AdminImage,
  imageQueryKey,
  type LoadedImage,
} from "@/queries/image-query";
import {
  FILTERED_IMAGES_KEY,
  IMAGES_QUERY_KEY,
  updateImagePage,
} from "@/queries/images-query";
import { tagsQueryKey } from "@/queries/tags-query";

/** 画像を変えた応答を、画像を見る画面と一覧のキャッシュに当てる関数を返す。 */
export const useImageCache = () => {
  const { refresh, update, updatePages } = useApiCache();

  return {
    /** 書き換えか公開状態の変更の応答のうち、その操作が変えた欄を、詳細と一覧に当てる。 */
    applyChange: async (
      result: AdminImage,
      kind: "text" | "publication",
    ): Promise<void> => {
      const apply = mergeImageChange(result, kind);

      await Promise.all([
        update<LoadedImage>(imageQueryKey(result.id), (current) =>
          current._tag === "Succeeded"
            ? { ...current, data: apply(current.data) }
            : current,
        ),
        updatePages(
          { prefix: IMAGES_QUERY_KEY },
          updateImagePage(result.id, apply),
        ),
        refresh(IMAGE_COUNTS_KEY, "active"),
      ]);

      if (kind === "publication") {
        await Promise.all([
          refresh(FILTERED_IMAGES_KEY, "active"),
          refresh(IMAGE_NEIGHBORS_QUERY_KEY, "active"),
          refresh(tagsQueryKey({ excludesUnpublished: true }), "active"),
        ]);
      }
    },
    /** 無くなった画像を、読み込んだ一覧から外す。 */
    dropFromList: (id: string): Promise<void> =>
      removeImageFromLists({ refresh, updatePages }, id),
    /** 画像の詳細を、server が返した「無い」という結果に替える。 */
    replaceImage: (
      id: string,
      result: Extract<LoadedImage, Record<"_tag", "Failed">>,
    ): Promise<void> => update<LoadedImage>(imageQueryKey(id), () => result),
    /** 画像の詳細を取り直す。 */
    refreshImage: (id: string, refetchType?: "all" | "active"): Promise<void> =>
      refresh(imageQueryKey(id), refetchType),
    /** 一覧と枚数を取り直す。 */
    refreshList: async (): Promise<void> => {
      await Promise.all([
        refresh(IMAGES_QUERY_KEY, "active"),
        refresh(IMAGE_COUNTS_KEY, "active"),
      ]);
    },
    /** カバーを出す記事の一覧を取り直す。 */
    refreshArticles: async (): Promise<void> => {
      await Promise.all([
        refresh(ARTICLES_QUERY_KEY),
        refresh(DRAFTS_QUERY_KEY),
      ]);
    },
    /** 表示している画像の前後を取り直す。 */
    refreshNeighbors: (): Promise<void> =>
      refresh(IMAGE_NEIGHBORS_QUERY_KEY, "active"),
  };
};
