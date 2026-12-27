import type { ApiClient, ApiInputs } from "@/api/api-types";
import { callApi } from "@/api/call-api";
import type { ApiCache } from "@/api/server-state/api-cache";
import {
  ARTICLES_QUERY_KEY,
  DRAFTS_QUERY_KEY,
} from "@/queries/article-list-keys";
import { IMAGE_COUNTS_KEY } from "@/queries/image-counts-query";
import { IMAGES_QUERY_KEY } from "@/queries/images-query";
import { createTag, tagsQueryKey } from "@/queries/tags-query";

/** タグの作成、改名、削除で使用する操作と入力。 */
export type TagEdit =
  | (Record<"kind", "create"> & ApiInputs["admin"]["tags"]["create"])
  | (Record<"kind", "rename" | "delete"> &
      ApiInputs["admin"]["tags"]["rename"]);

/** タグを作成し、名前を変え、または未使用のタグを削除する。 */
export const editTag = (api: ApiClient, edit: TagEdit) => {
  switch (edit.kind) {
    case "create":
      return createTag(api, edit.name);
    case "rename":
      return callApi(api.admin.tags.rename({ id: edit.id, name: edit.name }), [
        "NAME_TAKEN",
        "NOT_FOUND",
      ]);
    case "delete":
      return callApi(api.admin.tags.delete({ id: edit.id }), [
        "NOT_FOUND",
        "TAG_IN_USE",
      ]);
  }
};

/** タグを固定タグにして末尾に足す。 */
export const pinTag = (api: ApiClient, id: string) =>
  callApi(api.admin.tags.pin({ id }), ["NOT_FOUND"]);

/** 固定タグを普通のタグに戻す。 */
export const unpinTag = (api: ApiClient, id: string) =>
  callApi(api.admin.tags.unpin({ id }), ["NOT_FOUND", "TAG_IN_USE"]);

/** すべての固定タグを指定した順に並べ直す。 */
export const reorderPinnedTags = (api: ApiClient, tagIds: readonly string[]) =>
  callApi(api.admin.tags.reorderPinned({ tagIds: [...tagIds] }), [
    "ORDER_MISMATCH",
  ]);

/** タグの名前・固定・並び順の変更と削除を、タグを出すすべての一覧と画像の取得結果に反映する。 */
export const refreshTags = async ({
  refresh,
}: Pick<ApiCache, "refresh">): Promise<void> => {
  await Promise.all([
    refresh(tagsQueryKey()),
    refresh(["admin", "images"], "active"),
    refresh(IMAGES_QUERY_KEY),
    refresh(IMAGE_COUNTS_KEY),
    refresh(ARTICLES_QUERY_KEY),
    refresh(DRAFTS_QUERY_KEY),
  ]);
};
