import type { ApiClient } from "@/api/api-types";
import { callApi } from "@/api/call-api";
import type { AdminImage } from "@/queries/image-query";

/** 画像に付けるタグ。 */
export type AttachedTag = AdminImage["tags"][number];

/** 画像追加中に送ったタグの作成を識別するキー。 */
export const DRAFT_TAG_KEY = ["admin", "image-tags", "upload-draft"] as const;

/** タグを付けるか外す画像。 */
type Assignment = {
  /** 画像の ID。 */
  readonly id: string;
  /** 付けるか外すタグの ID。 */
  readonly tagId: string;
  /** タグを付けるか。 */
  readonly assigned: boolean;
};

/** 画像とタグの関連を1件変更する。 */
export const changeImageTag = (
  api: ApiClient,
  { id, tagId, assigned }: Assignment,
) =>
  callApi(
    assigned
      ? api.admin.images.addTag({ id, tagId })
      : api.admin.images.removeTag({ id, tagId }),
    ["NOT_FOUND"],
  );
