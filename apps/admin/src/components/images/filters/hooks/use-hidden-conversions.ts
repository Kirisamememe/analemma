import { processingCount } from "../logic/available-image-counts";

import { useAppContext } from "@/api/app-context";
import { useApiCache } from "@/api/server-state/server-state";
import { useApiPolling } from "@/api/server-state/use-api-polling";
import {
  IMAGE_COUNTS_KEY,
  hiddenConversionsKey,
  loadImageCounts,
} from "@/queries/image-counts-query";
import {
  type CountedImages,
  type ImageListOptions,
  refreshStatusFilters,
} from "@/queries/images-query";

const POLL_MS = 2000;

/** 一覧に出ない変換中の画像の枚数を見張る。 */
export const useHiddenConversions = (
  filter: ImageListOptions,
  counts: CountedImages["counts"] | undefined,
): void => {
  const { api } = useAppContext();
  const { refresh } = useApiCache();
  const pending = processingCount(counts);

  const watch =
    pending > 0 && filter.statuses?.includes("processing") === false;

  useApiPolling({
    key: hiddenConversionsKey(filter),
    every: () => POLL_MS,
    seed: pending,
    load: watch
      ? async () => {
          const remaining = processingCount(await loadImageCounts(api, filter));

          if (remaining !== pending) {
            await Promise.all([
              refresh(IMAGE_COUNTS_KEY, "active"),
              refreshStatusFilters(refresh),
            ]);
          }

          return remaining;
        }
      : undefined,
  });
};
