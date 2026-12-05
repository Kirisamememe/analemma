import type { ReactNode } from "react";

import { Text } from "@analemma/ui/layout";
import { merge } from "@analemma/ui/merge";
import { LoadingStatus } from "@analemma/ui/patterns";
import { Spinner } from "@analemma/ui/primitives/graphics";

/** 読み込み中の案内に渡す値。 */
type ViewerProgressProps = {
  /** 読み込み中の案内。 */
  label: string;
};

/** 画像の上に出す、読み込み中の案内。 */
export const ViewerProgress = ({ label }: ViewerProgressProps): ReactNode => {
  return (
    <>
      <LoadingStatus label={label} />
      <div
        aria-hidden="true"
        className={merge(
          "absolute top-4 flex items-center gap-2",
          "rounded-surface bg-surface px-4 py-2",
          "pointer-events-none loading-state-animation forced-colors:hidden",
        )}
      >
        <Spinner />
        <Text as="span">{label}</Text>
      </div>
    </>
  );
};
