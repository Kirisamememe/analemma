import {
  imageNeighborsQueryKey,
  loadImageNeighbors,
} from "../queries/image-neighbors-query";

import { useAppContext } from "@/api/app-context";
import { useApiQuery } from "@/api/server-state/server-state";
import { matchesStatus } from "@/components/images/logic/image-pages";
import type { ImageListOptions, ImageSummary } from "@/queries/images-query";

/** 一覧の並びで、前と次の画像の ID。 */
export type ImageNeighbors = {
  /** 前後の取得に失敗したときの状態と再試行。 */
  readonly failure?: Extract<
    ReturnType<typeof useApiQuery>,
    Record<"_tag", "Failed">
  >;
  /** 前の画像の ID。 */
  readonly previous: string | undefined;
  /** 次の画像の ID。 */
  readonly next: string | undefined;
};

const NONE: ImageNeighbors = { previous: undefined, next: undefined };

type NeighborOptions = {
  /** 一覧に指定した条件。 */
  options?: ImageListOptions;
  /** 今表示している画像。 */
  shown?: Pick<ImageSummary, "id" | "status"> | undefined;
};

/** 一覧で前後に並ぶ画像の ID を返す。 */
export const useImageNeighbors = (
  id: string,
  { options = {}, shown }: NeighborOptions = {},
): ImageNeighbors | undefined => {
  const { api } = useAppContext();

  const query = useApiQuery({
    key: imageNeighborsQueryKey(id, options),
    load: () => loadImageNeighbors(api, { ...options, id }),
  });

  if (shown?.id === id && !matchesStatus(shown, options.statuses)) return NONE;

  if (query._tag === "Loading") return undefined;

  if (query._tag === "Failed") return { ...NONE, failure: query };

  if (query.data._tag !== "Succeeded") return NONE;

  const { previous, next } = query.data.data;

  return { previous: previous ?? undefined, next: next ?? undefined };
};
