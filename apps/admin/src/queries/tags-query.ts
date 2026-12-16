import type { ApiClient, ApiInputs, ApiOutputs } from "@/api/api-types";
import { callApi } from "@/api/call-api";
import type { useApiCache } from "@/api/server-state/server-state";

/** 固定タグかどうかと、画像の使用枚数を持つタグ。 */
export type Tag = ApiOutputs["admin"]["tags"]["list"]["tags"][number];

/** 画像や記事に付けるタグ。 */
export type AttachedTag = Pick<Tag, "id" | "name">;

/** タグの使用枚数に数える画像の範囲。 */
type ImageScope = NonNullable<ApiInputs["admin"]["tags"]["list"]>;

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

/** タグの編集をタグ一覧・画像の取得結果に反映する。 */
export const invalidateTags = async (cache: ReturnType<typeof useApiCache>) => {
  await Promise.all([
    cache.refresh(tagsQueryKey(), "active"),
    cache.refresh(["admin", "images"], "active"),
  ]);
};
