import type { ApiQueryResult } from "@/api/server-state/server-state";

/** 絞り込みの帯で読み込めなかった取得と、まとめて取り直す操作。 */
export type FilterFailure = {
  /** タグを読み込めなかったか。 */
  readonly tags: boolean;
  /** 読み込めなかった取得のどれかを取り直しているか。 */
  readonly isRetrying: boolean;
  /** 読み込めなかった取得をすべて取り直す関数。 */
  readonly retry: () => void;
};

/** タグと枚数の取得のうち、読み込めなかったものをまとめる。 */
export const filterFailure = (
  tags: ApiQueryResult<unknown>,
  counts: ApiQueryResult<unknown>,
): FilterFailure | undefined => {
  const failed = [tags, counts].filter((query) => query._tag === "Failed");

  if (failed.length === 0) return undefined;

  return {
    tags: tags._tag === "Failed",
    isRetrying: failed.some(({ isRetrying }) => isRetrying),
    retry: () => {
      for (const { retry } of failed) retry();
    },
  };
};
