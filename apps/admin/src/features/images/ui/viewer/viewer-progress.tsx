import type { ReactNode } from "react";

import { Cluster } from "@analemma/ui/layout";
import { LoadingStatus } from "@analemma/ui/patterns";
import { Spinner } from "@analemma/ui/primitives/graphics";
import { Text } from "@analemma/ui/typography";

/** 読み込み中の案内に渡す値。 */
type Props = {
  /** 読み込み中の案内。 */
  label: string;
};

/** 画像の上に出す、読み込み中の案内。 */
export const ViewerProgress = ({ label }: Props): ReactNode => {
  return (
    <>
      <LoadingStatus label={label} />
      <Cluster
        aria-hidden
        className={[
          "absolute top-4",
          "rounded-surface bg-surface px-4 py-2",
          "pointer-events-none loading-state-animation forced-colors:hidden",
        ]}
        gap={2}
        wrap={false}
      >
        <Spinner />
        <Text as="span">{label}</Text>
      </Cluster>
    </>
  );
};
