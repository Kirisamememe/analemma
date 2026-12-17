import type { ApiClient, ApiOutputs } from "@/api/api-types";
import { callApi } from "@/api/call-api";

/** 記事の公開・非公開の切り替えが返す記事の要約。 */
export type UpdatedArticle = ApiOutputs["admin"]["articles"]["publish"];

/** 記事の公開状態を変えた結果。 */
export type PublicationResult<Done extends "Published" | "Unpublished"> =
  | {
      /** 切り替えに成功した結果。 */
      readonly _tag: Done;
      /** 更新後の記事。 */
      readonly article: UpdatedArticle;
    }
  | {
      /** もう無い記事だった。 */
      readonly _tag: "NotFound";
    };

/** 記事を公開する。 */
export const publishArticle = async (
  api: ApiClient,
  id: string,
): Promise<PublicationResult<"Published">> => {
  const result = await callApi(api.admin.articles.publish({ id }), [
    "NOT_FOUND",
  ]);

  return result._tag === "Failed"
    ? { _tag: "NotFound" }
    : { _tag: "Published", article: result.data };
};

/** 記事を非公開にする(下書きは、非公開の記事になる)。 */
export const unpublishArticle = async (
  api: ApiClient,
  id: string,
): Promise<PublicationResult<"Unpublished">> => {
  const result = await callApi(api.admin.articles.unpublish({ id }), [
    "NOT_FOUND",
  ]);

  return result._tag === "Failed"
    ? { _tag: "NotFound" }
    : { _tag: "Unpublished", article: result.data };
};

/** 記事を削除した結果。 */
export type DeletionResult = {
  /** 削除できたか、もう無い記事だったか。 */
  readonly _tag: "Deleted" | "NotFound";
};

/** 記事か下書きを削除する。 */
export const deleteArticle = async (
  api: ApiClient,
  id: string,
): Promise<DeletionResult> => {
  const result = await callApi(api.admin.articles.delete({ id }), [
    "NOT_FOUND",
  ]);

  return { _tag: result._tag === "Failed" ? "NotFound" : "Deleted" };
};
