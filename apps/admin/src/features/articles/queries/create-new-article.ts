import type { ApiClient, ApiOutputs } from "@/api/api-types";
import {
  type NewArticleOptions,
  toNewArticleInput,
} from "@/features/articles/logic/new-article";

/** 初期値で新規の下書きを作る。 */
export const createNewArticle = (
  api: ApiClient,
  options: NewArticleOptions,
): Promise<ApiOutputs["admin"]["articles"]["create"]> =>
  api.admin.articles.create(toNewArticleInput(options));
