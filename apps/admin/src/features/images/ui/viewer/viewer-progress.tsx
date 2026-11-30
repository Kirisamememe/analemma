import type { ReactNode } from "react";

import { Text } from "@analemma/ui/layout";
import { LoadingStatus } from "@analemma/ui/patterns";
import { Spinner } from "@analemma/ui/primitives/graphics";

import { viewerStyle as style } from "./viewer-styles";

/** 読み込み中の案内に渡す値。 */
type ViewerProgressProps = {
  /** 読み込み中の案内。 */
  label: string;
};

/** 写真の上に出す、読み込み中の案内。 */
export const ViewerProgress = ({ label }: ViewerProgressProps): ReactNode => {
  return (
    <>
      <LoadingStatus label={label} />
      <div aria-hidden="true" className={style.progress()}>
        <Spinner />
        <Text as="span">{label}</Text>
      </div>
    </>
  );
};
