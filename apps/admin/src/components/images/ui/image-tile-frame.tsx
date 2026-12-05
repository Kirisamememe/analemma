import type { ReactNode } from "react";

import { merge } from "@analemma/ui/merge";

/** 画像のタイルの枠に渡す値。 */
type ImageTileFrameProps = {
  /** 枠の中身(画像や骨組み)。 */
  children: ReactNode;
};

/** 画像の縦横比を保ち、一覧の行の高さに収める枠。 */
export const ImageTileFrame = ({
  children,
}: ImageTileFrameProps): ReactNode => (
  <span
    className={merge(
      "relative aspect-(--media-aspect) w-full overflow-hidden rounded-control bg-surface-muted",
      "min-h-28 @md:max-h-66 @md:min-h-44",
    )}
  >
    {children}
  </span>
);
