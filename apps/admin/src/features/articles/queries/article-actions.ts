import type { ApiClient } from "@/api/api-types";
import { callApi } from "@/api/call-api";

/** 記事の公開状態を変えた結果。 */
export type PublicationResult<Done extends "Published" | "Unpublished"> = {
  /** どの結果か(もう無い記事は NotFound)。 */
  readonly _tag: Done | "NotFound";
};

/** 記事を公開する。 */
export const publishArticle = async (
  api: ApiClient,
  id: string,
): Promise<PublicationResult<"Published">> => {
  const result = await callApi(api.admin.articles.publish({ id }), [
    "NOT_FOUND",
  ]);

  return { _tag: result._tag === "Failed" ? "NotFound" : "Published" };
};

/** 記事を非公開にする(下書きは、非公開の記事になる)。 */
export const unpublishArticle = async (
  api: ApiClient,
  id: string,
): Promise<PublicationResult<"Unpublished">> => {
  const result = await callApi(api.admin.articles.unpublish({ id }), [
    "NOT_FOUND",
  ]);

  return { _tag: result._tag === "Failed" ? "NotFound" : "Unpublished" };
};
