import { useParams } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { ImageViewerContext } from "./image-viewer-context";
import { useImageVisit } from "./use-image-visit";
import { ViewerScreen } from "./viewer-screen";

import { useRetainedData } from "@/api/server-state/use-retained-data";
import { IMAGE_LIST_KEYS } from "@/queries/image-list-keys";

/** ナビの外に置く画像のビューア。 */
export const ImageViewerPage = (): ReactNode => {
  const id = useParams({
    from: "/images/$id",
    select: (params) => params.id.toLowerCase(),
  });

  const state = useImageVisit(id);

  useRetainedData(IMAGE_LIST_KEYS); // 一覧へ戻ったときに、取り直さずに出す

  return (
    <ImageViewerContext value={state}>
      <ViewerScreen />
    </ImageViewerContext>
  );
};
