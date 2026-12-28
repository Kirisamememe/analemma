import type { ApiClient, ApiInputs, ApiOutputs } from "@/api/api-types";
import { callApi } from "@/api/call-api";

/** 固定タグかどうかと、画像の使用枚数を持つタグ。 */
export type Tag = ApiOutputs["admin"]["tags"]["list"]["tags"][number];

/** 画像や記事に付けるタグ。 */
export type AttachedTag = Pick<Tag, "id" | "name">;

/** タグの一覧の query キー。 */
export const tagsQueryKey = () => ["admin", "tags", "list"] as const;

/** タグの一覧と、各タグに属する画像の枚数を読む。 */
export const loadTags = (
  api: ApiClient,
  input: ApiInputs["admin"]["tags"]["list"] = {},
) => api.admin.tags.list(input);

/** 普通のタグを作成する。 */
export const createTag = (api: ApiClient, name: string) =>
  callApi(api.admin.tags.create({ name }), ["NAME_TAKEN"]);
