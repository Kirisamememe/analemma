import type { ReactNode } from "react";

import { LoadingStatus } from "@analemma/ui/patterns";
import { Skeleton } from "@analemma/ui/primitives/graphics";

import { ViewerLayout } from "./layout/viewer-layout";
import { ViewerPanel } from "./layout/viewer-panel";
import { ViewerStage } from "./layout/viewer-stage";

/** 画像ビューアの読み込み中表示に渡す値。 */
type Props = {
  /** 読み込んでいることを伝える文言。 */
  label: string;
};

/** 画像ビューアの 2 ペインの形で出す、読み込み中の skeleton。 */
export const ViewerLoading = ({ label }: Props): ReactNode => (
  <>
    <LoadingStatus label={label} />
    <ViewerLayout aria-hidden className="loading-state-animation">
      <ViewerStage>
        <span className="relative aspect-image max-h-full w-full overflow-hidden rounded-control">
          <Skeleton shape="media" width="full" />
        </span>
      </ViewerStage>
      <ViewerPanel>
        <Skeleton shape="text" width="lg" />
        <Skeleton shape="caption" width="sm" />
        <Skeleton shape="text" width="md" />
        <Skeleton shape="caption" width="lg" />
      </ViewerPanel>
    </ViewerLayout>
  </>
);
