import type { ApiCache } from "@/api/server-state/api-cache";
import {
  ARTICLES_QUERY_KEY,
  DRAFTS_QUERY_KEY,
} from "@/queries/article-list-keys";
import { IMAGE_COUNTS_KEY } from "@/queries/image-counts-query";
import { IMAGES_QUERY_KEY, updateImagePage } from "@/queries/images-query";
import { tagsQueryKey } from "@/queries/tags-query";

/** 無くなった画像を一覧から外し、枚数・タグと、カバーを出す記事の一覧に反映する。 */
export const removeImageFromLists = async (
  { refresh, updatePages }: Pick<ApiCache, "refresh" | "updatePages">,
  id: string,
): Promise<void> => {
  await Promise.all([
    updatePages({ prefix: IMAGES_QUERY_KEY }, updateImagePage(id)),
    refresh(IMAGE_COUNTS_KEY, "active"),
    refresh(tagsQueryKey(), "active"),
    refresh(ARTICLES_QUERY_KEY),
    refresh(DRAFTS_QUERY_KEY),
  ]);
};

/** 画像のタグの付け外しを、タグの一覧と画像の取得結果に反映する。 */
export const refreshImageTags = async ({
  refresh,
}: Pick<ApiCache, "refresh">): Promise<void> => {
  await Promise.all([
    refresh(tagsQueryKey(), "active"),
    refresh(["admin", "images"], "active"),
  ]);
};
