import type { ContentReferences, ContentResolvers } from "@analemma/contract";

import type { PublishedValues } from "../../../queries/published-values-query";
import {
  type JsonNode,
  JsonNote,
} from "../../../ui/editor/panel/json/logic/json-lines";

import type { ApiQueryResult } from "@/api/server-state/server-state";

const SHOWN_ARTICLES = 3;
const NOTHING: PublishedValues = { images: {}, collections: {} };

/** 値の代わりや続きに書く文言。 */
type Messages = {
  /** 読み込んでいるとき。 */
  readonly loading: string;
  /** 読み込めなかったとき。 */
  readonly failed: string;
  /** 省いた記事の件数から作る文言。 */
  readonly rest: (count: number) => string;
};

/** 画面に見せる値か代わりの文言を、中身の ID から引く関数にする。 */
export const toShownValues = (
  loaded: ApiQueryResult<PublishedValues>,
  { loading, failed, rest }: Messages,
): ContentResolvers<JsonNode> => {
  const { images, collections } =
    loaded._tag === "Loaded" ? loaded.data : NOTHING;

  const missing = new JsonNote(loaded._tag === "Failed" ? failed : loading);

  return {
    image: (id) => images[id] ?? missing,
    articleCollection: (tagId) => {
      const articles = collections[tagId];

      if (articles === undefined) return missing;

      if (articles.length <= SHOWN_ARTICLES) return articles;

      return [
        ...articles.slice(0, SHOWN_ARTICLES),
        new JsonNote(rest(articles.length - SHOWN_ARTICLES)),
      ];
    },
  };
};

/** コピーする値を、中身の ID から引く関数にする。 */
export const toCopiedValues = (
  loaded: ApiQueryResult<PublishedValues>,
  { imageIds, collectionTagIds }: ContentReferences,
): ContentResolvers<JsonNode> | undefined => {
  const { images, collections } =
    loaded._tag === "Loaded" ? loaded.data : NOTHING;

  const isComplete =
    imageIds.every((id) => id in images) &&
    collectionTagIds.every((id) => id in collections);

  return isComplete
    ? {
        image: (id) => images[id] ?? null,
        articleCollection: (tagId) => collections[tagId] ?? [],
      }
    : undefined;
};
