import type { ApiClient, ApiInputs } from "@/api/api-types";

/** 画像の枚数の query のキーの頭。 */
export const IMAGE_COUNTS_KEY = ["admin", "images", "counts"] as const;

/** 絞り込み前の総枚数・タグ無しの枚数と、条件に合う枚数を読む。 */
export const loadImageCounts = (
  api: ApiClient,
  filter: ApiInputs["admin"]["images"]["counts"],
) => api.admin.images.counts(filter);

/** 一覧に出ない変換中の画像の枚数を取り直す query のキー。 */
export const hiddenConversionsKey = (
  filter: ApiInputs["admin"]["images"]["counts"],
) => ["admin", "images", "hidden-conversions", filter] as const;
