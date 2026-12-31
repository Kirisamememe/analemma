import type { ApiClient, ApiInputs } from "@/api/api-types";

/** 画像の枚数の query のキーの prefix。 */
export const IMAGE_COUNTS_KEY = ["admin", "images", "counts"] as const;

/** 絞り込み前の総枚数・タグ無しの枚数と、条件に合う枚数を読む。 */
export const loadImageCounts = (
  api: ApiClient,
  filter: ApiInputs["admin"]["images"]["counts"],
) => api.admin.images.counts(filter);
