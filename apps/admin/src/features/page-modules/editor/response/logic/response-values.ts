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

/** 画面に見せる値を中身の ID から引く関数。無い間は代わりの文言を返し、記事は初めの数件に絞る。 */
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

/** コピーする値を中身の ID から引く関数。まだ届いていない値があれば、値の欠けた JSON を渡さないように undefined を返す。 */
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
