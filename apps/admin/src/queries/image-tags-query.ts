import type { ApiClient, ApiOutputs } from "@/api/api-types";
import { callApi } from "@/api/call-api";
import type { useApiCache } from "@/api/server-state/server-state";

/** 管理順と画像の使用枚数を持つタグ。 */
export type ImageTag = ApiOutputs["admin"]["imageTags"]["list"]["tags"][number];

/** 画像タグの一覧の query キー。 */
export const imageTagsQueryKey = () => ["admin", "imageTags", "list"] as const;

/** タグの一覧と、各タグに属する画像の枚数を読む。 */
export const loadImageTags = (api: ApiClient) => api.admin.imageTags.list();

/** 画像のタグを作成する。 */
export const createImageTag = (api: ApiClient, name: string) =>
  callApi(api.admin.imageTags.create({ name }), ["NAME_TAKEN"]);

/** タグの編集をタグ一覧・画像・シリーズの取得結果に反映する。 */
export const invalidateImageTags = async (
  cache: ReturnType<typeof useApiCache>,
) => {
  await Promise.all([
    cache.refresh(imageTagsQueryKey(), "active"),
    cache.refresh(["admin", "images"], "active"),
    cache.refresh(["admin", "series"], "active"),
  ]);
};
