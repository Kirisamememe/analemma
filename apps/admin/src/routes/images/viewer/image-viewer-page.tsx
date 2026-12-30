import { useParams } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { ImageViewerContext } from "./image-viewer-context";
import { useImageVisit } from "./use-image-visit";
import { ViewerScreen } from "./viewer-screen";

import { useRetainedData } from "@/api/server-state/use-retained-data";
import { IMAGES_QUERY_KEY } from "@/queries/images-query";
import { tagsQueryKey } from "@/queries/tags-query";

const RETAINED_KEYS = [IMAGES_QUERY_KEY, tagsQueryKey()];

/** ナビの外に置く画像のビューア。 */
export const ImageViewerPage = (): ReactNode => {
  const id = useParams({
    from: "/images/$id",
    select: (params) => params.id.toLowerCase(),
  });

  const state = useImageVisit(id);

  useRetainedData(RETAINED_KEYS); // 一覧へ戻ったときに、取り直さずに出す

  return (
    <ImageViewerContext value={state}>
      <ViewerScreen />
    </ImageViewerContext>
  );
};
