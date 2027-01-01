import type { ApiClient, ApiInputs } from "@/api/api-types";
import { callApi } from "@/api/call-api";
import type { ImageListOptions } from "@/queries/images-query";

/** 前後の画像の ID を読む query のキーの prefix。 */
export const IMAGE_NEIGHBORS_QUERY_KEY = [
  "admin",
  "images",
  "neighbors",
] as const;

/** 指定した画像の前後にある画像の ID を読む query のキー。 */
export const imageNeighborsQueryKey = (
  id: string,
  options: ImageListOptions = {},
) => [...IMAGE_NEIGHBORS_QUERY_KEY, id.toLowerCase(), options] as const;

/** 一覧の並びで、指定した画像の前後にある画像の ID を読む。 */
export const loadImageNeighbors = (
  api: ApiClient,
  input: ApiInputs["admin"]["images"]["browseNeighbors"],
) => callApi(api.admin.images.browseNeighbors(input), ["NOT_FOUND"]);
