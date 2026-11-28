import type { ApiClient, ApiInputs } from "@/api/api-types";
import { callApi } from "@/api/call-api";
import type { ImageListOptions } from "@/queries/images-query";

/** 前後の画像の ID の、query のキーの頭。 */
export const IMAGE_NEIGHBORS_QUERY_KEY = [
  "admin",
  "images",
  "neighbors",
] as const;

/** 画像の前後の画像の ID の、query のキー。 */
export const imageNeighborsQueryKey = (
  id: string,
  options: ImageListOptions = {},
) => [...IMAGE_NEIGHBORS_QUERY_KEY, id.toLowerCase(), options] as const;

/** 一覧の並びで、画像の前後の画像の ID を読む。 */
export const loadImageNeighbors = (
  api: ApiClient,
  input: ApiInputs["admin"]["images"]["browseNeighbors"],
) => callApi(api.admin.images.browseNeighbors(input), ["NOT_FOUND"]);
