import type { InfiniteData, Query, QueryClient } from "@tanstack/react-query";

import { LIST_META } from "@/api/server-state/server-state";
import { KINDS_QUERY_KEY } from "@/features/page-modules/kinds/queries/kinds-query";
import { PAGE_MODULES_QUERY_KEY } from "@/features/page-modules/queries/page-modules-query";
import {
  ARTICLES_QUERY_KEY,
  DRAFTS_QUERY_KEY,
} from "@/queries/article-list-keys";
import { IMAGE_COUNTS_KEY } from "@/queries/image-counts-query";
import { IMAGE_QUERY_KEY } from "@/queries/image-query";
import { IMAGES_QUERY_KEY } from "@/queries/images-query";
import { tagsQueryKey } from "@/queries/tags-query";

const KEPT = { gcTime: 15 * 60_000 } as const;
const LIST = { ...KEPT, meta: { [LIST_META]: true } } as const;

/** 見る画面のデータを離れてから15分残す設定をし、画像のタブの出入りを受け取る関数を返す。 */
export const keepViewData = (queryClient: QueryClient) => {
  let enteredImagesAt: number | undefined;

  const staleTime = ({ state }: Query): number =>
    enteredImagesAt !== undefined && state.dataUpdatedAt >= enteredImagesAt
      ? Infinity // 画像のタブにいる間に取得したデータは、詳細から戻っても取り直さない
      : 0;

  for (const key of [
    ARTICLES_QUERY_KEY,
    DRAFTS_QUERY_KEY,
    PAGE_MODULES_QUERY_KEY,
    KINDS_QUERY_KEY,
  ]) {
    queryClient.setQueryDefaults(key, LIST);
  }

  for (const key of [IMAGES_QUERY_KEY, IMAGE_COUNTS_KEY, tagsQueryKey()]) {
    queryClient.setQueryDefaults(key, { ...LIST, staleTime });
  }

  queryClient.setQueryDefaults(IMAGE_QUERY_KEY, KEPT); // 編集の画面の画像の欄も使うので、失敗の扱いは画面が決める

  return {
    /** 画像のタブに入ったことを受け取る。 */
    enterImages: (): void => {
      if (enteredImagesAt !== undefined) return;

      enteredImagesAt = Date.now();

      for (const [queryKey, data] of queryClient.getQueriesData<
        InfiniteData<unknown>
      >({
        queryKey: IMAGES_QUERY_KEY,
      })) {
        if (data === undefined) continue;

        const { pages, pageParams } = data;

        queryClient
          .getQueryCache()
          .find({ queryKey, exact: true })
          ?.setState({
            data: {
              pages: pages.slice(0, 1), // 続きまで読んだ一覧を、入り直すたびに全部は取り直さない
              pageParams: pageParams.slice(0, 1),
            },
          });
      }
    },
    /** 画像のタブから出たことを受け取る。 */
    leaveImages: (): void => {
      enteredImagesAt = undefined;
    },
  };
};
