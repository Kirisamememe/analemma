import type { ApiClient, ApiInputs } from "@/api/api-types";
import { callApi } from "@/api/call-api";
import { createTag } from "@/queries/tags-query";

/** タグの作成、改名、固定の解除、削除で使用する操作と入力。 */
export type TagEdit =
  | (Record<"kind", "create"> & ApiInputs["admin"]["tags"]["create"])
  | (Record<"kind", "rename" | "delete" | "unpin"> &
      ApiInputs["admin"]["tags"]["rename"]);

/** タグを作成し、名前を変え、固定を外し、または未使用のタグを削除する。 */
export const editTag = (api: ApiClient, edit: TagEdit) => {
  switch (edit.kind) {
    case "create":
      return createTag(api, edit.name);
    case "rename":
      return callApi(api.admin.tags.rename({ id: edit.id, name: edit.name }), [
        "NAME_TAKEN",
        "NOT_FOUND",
      ]);
    case "unpin":
      return unpinTag(api, edit.id);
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
  callApi(api.admin.tags.unpin({ id }), ["NOT_FOUND"]);

/** すべての固定タグを指定した順に並べ直す。 */
export const reorderPinnedTags = (api: ApiClient, tagIds: readonly string[]) =>
  callApi(api.admin.tags.reorderPinned({ tagIds: [...tagIds] }), [
    "ORDER_MISMATCH",
  ]);
