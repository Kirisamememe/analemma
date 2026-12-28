import type { ContentReferences } from "@analemma/contract";

import type { ApiClient, ApiOutputs } from "@/api/api-types";

/** 中身が指す画像と記事の、公開サイトが受け取る値。 */
export type PublishedValues =
  ApiOutputs["admin"]["pageModules"]["publishedValues"];

/** 公開サイトが受け取る値の、query のキーの先頭。 */
export const PUBLISHED_VALUES_QUERY_KEY = [
  "admin",
  "pageModules",
  "publishedValues",
] as const;

/** 中身が指すものごとの、公開サイトが受け取る値の、query のキー(ID の順は問わない)。 */
export const publishedValuesQueryKey = ({
  imageIds,
  collectionTagIds,
}: ContentReferences) =>
  [
    ...PUBLISHED_VALUES_QUERY_KEY,
    {
      imageIds: imageIds.toSorted(),
      collectionTagIds: collectionTagIds.toSorted(),
    },
  ] as const;

/** 中身が指す画像と記事を、公開サイトが受け取る値で読む。 */
export const loadPublishedValues = (
  api: ApiClient,
  { imageIds, collectionTagIds }: ContentReferences,
): Promise<PublishedValues> =>
  api.admin.pageModules.publishedValues({
    imageIds,
    tagIds: collectionTagIds,
  });
