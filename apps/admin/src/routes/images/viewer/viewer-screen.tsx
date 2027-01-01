import { memo, type ReactNode } from "react";

import { ImageViewerActions } from "./image-viewer-actions";
import { ImageVisitContent } from "./image-visit-content";
import { ViewerBack } from "./viewer-back";

import { PageTransition } from "@/components/shell/ui/page-transition";
import { ViewerFrame } from "@/features/images/ui/viewer/viewer-frame";

const ViewerScreenContent = (): ReactNode => (
  <PageTransition>
    <ViewerFrame back={<ViewerBack />} actions={<ImageViewerActions />}>
      <ImageVisitContent />
    </ViewerFrame>
  </PageTransition>
);

/** 上部のバーと一覧へのリンクを保ったまま、画像だけを切り替える画面。 */
export const ViewerScreen = memo(ViewerScreenContent);
