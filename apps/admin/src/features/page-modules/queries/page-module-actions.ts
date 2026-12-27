import type { PageModuleSummary } from "./page-modules-query";

import type { ApiClient } from "@/api/api-types";
import { callApi } from "@/api/call-api";

/** 公開状態を変えた結果。 */
export type PublicationResult =
  | {
      /** 変えられたか。 */
      readonly _tag: "Published" | "Unpublished";
      /** 変えた後のページモジュール。 */
      readonly page: PageModuleSummary;
    }
  | {
      /** ページモジュールが無かったか。 */
      readonly _tag: "NotFound";
    };

/** 公開状態の変え方。 */
export type PublicationChange = {
  /** ページモジュールの ID。 */
  readonly id: string;
  /** 公開するか(`false` なら非公開に戻す)。 */
  readonly published: boolean;
};

/** ページモジュールを公開するか、非公開に戻す。 */
export const setPublication = async (
  api: ApiClient,
  { id, published }: PublicationChange,
): Promise<PublicationResult> => {
  const result = await callApi(
    published
      ? api.admin.pageModules.publish({ id })
      : api.admin.pageModules.unpublish({ id }),
    ["NOT_FOUND"],
  );

  if (result._tag === "Failed") {
    return { _tag: "NotFound" };
  }

  return {
    _tag: result.data.published ? "Published" : "Unpublished",
    page: result.data,
  };
};
