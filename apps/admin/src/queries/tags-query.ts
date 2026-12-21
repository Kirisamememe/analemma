import type { ApiClient, ApiOutputs } from "@/api/api-types";
import { callApi } from "@/api/call-api";
import type { useApiCache } from "@/api/server-state/server-state";
import {
  ARTICLES_QUERY_KEY,
  DRAFTS_QUERY_KEY,
} from "@/queries/article-list-keys";
import { IMAGE_COUNTS_KEY } from "@/queries/image-counts-query";
import { type ImageScope, IMAGES_QUERY_KEY } from "@/queries/images-query";

/** 固定タグかどうかと、画像の使用枚数を持つタグ。 */
export type Tag = ApiOutputs["admin"]["tags"]["list"]["tags"][number];

/** 画像や記事に付けるタグ。 */
export type AttachedTag = Pick<Tag, "id" | "name">;

/** タグの一覧の query キー。 */
export const tagsQueryKey = ({ excludesUnpublished }: ImageScope = {}) =>
  excludesUnpublished === true
    ? (["admin", "tags", "list", { excludesUnpublished }] as const)
    : (["admin", "tags", "list"] as const);

/** タグの一覧と、各タグに属する画像の枚数を読む。 */
export const loadTags = (api: ApiClient, scope: ImageScope = {}) =>
  api.admin.tags.list(scope);

/** 普通のタグを作成する。 */
export const createTag = (api: ApiClient, name: string) =>
  callApi(api.admin.tags.create({ name }), ["NAME_TAKEN"]);

/** 画像のタグの付け外しを、タグの一覧と画像の取得結果に反映する。 */
export const refreshImageTags = async (
  cache: ReturnType<typeof useApiCache>,
): Promise<void> => {
  await Promise.all([
    cache.refresh(tagsQueryKey(), "active"),
    cache.refresh(["admin", "images"], "active"),
  ]);
};

/** タグの名前・固定・並び順の変更と削除を、タグを出すすべての一覧と画像の取得結果に反映する。 */
export const refreshTags = async (
  cache: ReturnType<typeof useApiCache>,
): Promise<void> => {
  await Promise.all([
    cache.refresh(tagsQueryKey()),
    cache.refresh(["admin", "images"], "active"),
    cache.refresh(IMAGES_QUERY_KEY),
    cache.refresh(IMAGE_COUNTS_KEY),
    cache.refresh(ARTICLES_QUERY_KEY),
    cache.refresh(DRAFTS_QUERY_KEY),
  ]);
};
