import { useParams } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { ImageViewerContext } from "./image-viewer-context";
import { useImageVisit } from "./use-image-visit";
import { ViewerScreen } from "./viewer-screen";

import { useRetainedData } from "@/api/server-state/use-retained-data";
import { IMAGE_COUNTS_KEY } from "@/queries/image-counts-query";
import { IMAGES_QUERY_KEY } from "@/queries/images-query";
import { tagsQueryKey } from "@/queries/tags-query";

const LIST_KEYS = [IMAGES_QUERY_KEY, IMAGE_COUNTS_KEY, tagsQueryKey()]; // 一覧へ戻ったときに、取り直さずに出す

/** ナビの外に置く画像のビューア。 */
export const ImageViewerPage = (): ReactNode => {
  const id = useParams({
    from: "/images/$id",
    select: (params) => params.id.toLowerCase(),
  });

  const state = useImageVisit(id);

  useRetainedData(LIST_KEYS);

  return (
    <ImageViewerContext value={state}>
      <ViewerScreen />
    </ImageViewerContext>
  );
};
