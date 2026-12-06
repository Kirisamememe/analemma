import type { ReactNode } from "react";

import { Cluster, Stack } from "@analemma/ui/layout";
import { Skeleton } from "@analemma/ui/primitives/graphics";

import { ImageTileFrame } from "./image-tile-frame";

import { LoadingState } from "@/components/states/ui/loading-state";

const PLACEHOLDERS = [
  { key: "a", aspect: 1.5 },
  { key: "b", aspect: 0.67 },
  { key: "c", aspect: 1.5 },
  { key: "d", aspect: 1 },
  { key: "e", aspect: 1.78 },
  { key: "f", aspect: 0.75 },
  { key: "g", aspect: 1.5 },
  { key: "h", aspect: 1.5 },
  { key: "i", aspect: 0.67 },
  { key: "j", aspect: 1.5 },
] as const;

/** 画像の骨組みに渡す値。 */
type ImageRowsPlaceholderProps = {
  /** 読み込んでいることを伝える文言。 */
  label: string;
};

/** 一覧を読み込む間に、画像の形の灰色の枠を並べる骨組み。 */
export const ImageRowsPlaceholder = ({
  label,
}: ImageRowsPlaceholderProps): ReactNode => (
  <LoadingState layout="custom" label={label}>
    <Cluster
      align="stretch"
      aria-hidden
      as="ul"
      className={["gap-x-3 gap-y-6", "after:grow-999"]}
      gap={0}
    >
      {PLACEHOLDERS.map(({ key, aspect }) => (
        <li
          className="min-w-0 grow-(--media-aspect)"
          key={key}
          style={{ "--media-aspect": String(aspect) }}
        >
          <Stack as="span" gap={2}>
            <ImageTileFrame>
              <Skeleton shape="media" width="full" />
            </ImageTileFrame>
          </Stack>
        </li>
      ))}
    </Cluster>
  </LoadingState>
);
