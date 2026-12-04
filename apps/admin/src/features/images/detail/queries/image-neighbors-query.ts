import type { ApiClient, ApiInputs } from "@/api/api-types";
import { callApi } from "@/api/call-api";
import {
  type ImageListOptions,
  IMAGE_NEIGHBORS_QUERY_KEY,
  STATUS_NEIGHBORS_KEY,
} from "@/queries/images-query";

/** 画像の前後の画像の ID の、query のキー。 */
export const imageNeighborsQueryKey = (
  id: string,
  options: ImageListOptions = {},
) =>
  [
    ...(options.statuses === undefined
      ? IMAGE_NEIGHBORS_QUERY_KEY
      : STATUS_NEIGHBORS_KEY),
    id.toLowerCase(),
    options,
  ] as const;

/** 一覧の並びで、画像の前後の画像の ID を読む。 */
export const loadImageNeighbors = (
  api: ApiClient,
  input: ApiInputs["admin"]["images"]["browseNeighbors"],
) => callApi(api.admin.images.browseNeighbors(input), ["NOT_FOUND"]);
