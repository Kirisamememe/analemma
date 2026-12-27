import { IMAGE_COUNTS_KEY } from "@/queries/image-counts-query";
import { IMAGES_QUERY_KEY } from "@/queries/images-query";
import { tagsQueryKey } from "@/queries/tags-query";

/** 画像の一覧の画面が読む、一覧・枚数・タグの query のキー。 */
export const IMAGE_LIST_KEYS = [
  IMAGES_QUERY_KEY,
  IMAGE_COUNTS_KEY,
  tagsQueryKey(),
] as const;
