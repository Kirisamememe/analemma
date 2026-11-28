import type { ApiClient, ApiInputs } from "@/api/api-types";
import { callApi } from "@/api/call-api";
import { createImageTag } from "@/queries/image-tags-query";

/** タグの作成、改名、削除で使用する操作と入力。 */
export type TagEdit =
  | (Record<"kind", "create"> & ApiInputs["admin"]["imageTags"]["create"])
  | (Record<"kind", "rename" | "delete"> &
      ApiInputs["admin"]["imageTags"]["rename"]);

/** タグを作成し、名前を変え、または未使用のタグを削除する。 */
export const editImageTag = (api: ApiClient, edit: TagEdit) => {
  switch (edit.kind) {
    case "create":
      return createImageTag(api, edit.name);
    case "rename":
      return callApi(
        api.admin.imageTags.rename({ id: edit.id, name: edit.name }),
        ["NAME_TAKEN", "NOT_FOUND"],
      );
    case "delete":
      return callApi(api.admin.imageTags.delete({ id: edit.id }), [
        "NOT_FOUND",
        "TAG_IN_USE",
      ]);
  }
};

/** 管理順を、すべてのタグの ID の並びで保存する。 */
export const reorderImageTags = (api: ApiClient, ids: readonly string[]) =>
  callApi(api.admin.imageTags.reorder({ tagIds: [...ids] }), [
    "ORDER_MISMATCH",
  ]);
