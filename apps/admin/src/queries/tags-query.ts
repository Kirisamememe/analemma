import type { AdminTag, TagMaterial } from "@analemma/contract";

import type { ApiClient } from "@/api/api-types";
import { callApi } from "@/api/call-api";

/** 固定タグかどうかを持つタグ。 */
export type Tag = AdminTag;

/** 画像や記事に付けるタグ。 */
export type AttachedTag = Pick<Tag, "id" | "name">;

/** 並べる順のタグの一覧。 */
export type TagList = Readonly<Record<"tags", readonly Tag[]>>;

/** タグの一覧を読むすべての query に共通の、キーの prefix。 */
export const TAG_LISTS_KEY = ["admin", "tags", "list"] as const;

/** 使用件数の内訳を添えたタグの一覧の query のキー。 */
export const TAG_USAGE_KEY = [...TAG_LISTS_KEY, "all"] as const;

/** 1つの素材での件数の順に並べた、タグの一覧の query のキー。 */
export const tagsKey = (material: TagMaterial) =>
  [...TAG_LISTS_KEY, material] as const;

/** すべてのタグを、1つの素材での件数の順に読む。 */
export const loadTags = (
  api: ApiClient,
  material: TagMaterial,
): Promise<TagList> => api.admin.tags.list({ scope: material });

/** 普通のタグを作成する。 */
export const createTag = (api: ApiClient, name: string) =>
  callApi(api.admin.tags.create({ name }), ["NAME_TAKEN"]);
