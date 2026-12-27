import type { ApiClient } from "@/api/api-types";
import { callApi } from "@/api/call-api";
import type { useApiCache } from "@/api/server-state/server-state";
import {
  ARTICLES_QUERY_KEY,
  DRAFTS_QUERY_KEY,
} from "@/queries/article-list-keys";
import { tagsQueryKey } from "@/queries/tags-query";

/** タグを付けるか外す記事。 */
type Assignment = {
  /** 記事の ID。 */
  readonly id: string;
  /** 付けるか外すタグの ID。 */
  readonly tagId: string;
  /** タグを付けるか。 */
  readonly assigned: boolean;
};

/** 記事とタグの関連を1件変更する(記事かタグが無ければ NOT_FOUND の結果を返す)。 */
export const changeArticleTag = (
  api: ApiClient,
  { id, tagId, assigned }: Assignment,
) =>
  callApi(
    assigned
      ? api.admin.articles.addTag({ id, tagId })
      : api.admin.articles.removeTag({ id, tagId }),
    ["NOT_FOUND"],
  );

/** 記事のタグの付け外しを、タグの一覧・記事の一覧・下書きの棚の取得結果に反映する。 */
export const refreshArticleTags = async (
  cache: ReturnType<typeof useApiCache>,
): Promise<void> => {
  await Promise.all([
    cache.refresh(tagsQueryKey()),
    cache.refresh(ARTICLES_QUERY_KEY),
    cache.refresh(DRAFTS_QUERY_KEY),
  ]);
};
