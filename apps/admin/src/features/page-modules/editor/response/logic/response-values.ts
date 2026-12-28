import type { ContentResolvers } from "@analemma/contract";

import type { PublishedValues } from "../../../queries/published-values-query";
import {
  type JsonNode,
  JsonNote,
} from "../../../ui/editor/panel/json/logic/json-lines";

import type { ApiQueryResult } from "@/api/server-state/server-state";

/** 値の代わりや続きに書く文言。 */
type Messages = {
  /** 読み込んでいるとき。 */
  readonly loading: string;
  /** 読み込めなかったとき。 */
  readonly failed: string;
  /** 省いた記事の件数から作る文言。 */
  readonly rest: (count: number) => string;
};

/** 読み込んだ公開用の値を中身の ID から引き、無い間は代わりの文言を返す関数にする。 */
export const toResponseValues = (
  loaded: ApiQueryResult<PublishedValues>,
  { loading, failed, rest }: Messages,
): ContentResolvers<JsonNode> => {
  const values = loaded._tag === "Loaded" ? loaded.data : undefined;
  const missing = new JsonNote(loaded._tag === "Failed" ? failed : loading);

  return {
    image: (id) => values?.images[id] ?? missing,
    articleCollection: (tagId) => {
      const collection = values?.collections[tagId];

      if (collection === undefined) return missing;

      const { articles, total } = collection;

      return total === articles.length
        ? articles
        : [...articles, new JsonNote(rest(total - articles.length))];
    },
  };
};
