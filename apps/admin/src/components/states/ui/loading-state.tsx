import type { ReactNode } from "react";

import { Cluster, Stack } from "@analemma/ui/layout";
import { mediaLayout } from "@analemma/ui/layout/media-layout";
import { LoadingStatus } from "@analemma/ui/patterns";
import { Skeleton } from "@analemma/ui/primitives/graphics";

const ROWS = [0, 1, 2] as const;

/** 読み込み中の欄に渡す値。 */
type LoadingStateProps = {
  /** 読み込んでいることを伝える文言。 */
  label: string;
} & (
  | {
      /** 読み込む中身の形(一覧・フォーム・画像と情報)。 */
      layout: "list" | "form" | "media";
    }
  | {
      /** 画面の形に合わせた骨組み。 */
      layout: "custom";
      /** 読み込み中に表示する骨組み。 */
      children: ReactNode;
    }
);

/** 中身の形をなぞる骨組みで、読み込んでいることを伝える欄。 */
export const LoadingState = (props: LoadingStateProps): ReactNode => {
  if (props.layout === "media") {
    return (
      <div
        className={mediaLayout.body({ className: "loading-state-animation" })}
      >
        <LoadingStatus label={props.label} />
        <div aria-hidden="true" className={mediaLayout.stage()}>
          <span className="relative aspect-image max-h-full w-full overflow-hidden rounded-control">
            <Skeleton shape="media" width="full" />
          </span>
        </div>
        <div aria-hidden="true" className={mediaLayout.panel()}>
          <Skeleton shape="text" width="lg" />
          <Skeleton shape="caption" width="sm" />
          <Skeleton shape="text" width="md" />
          <Skeleton shape="caption" width="lg" />
        </div>
      </div>
    );
  }

  if (props.layout === "custom") {
    return (
      <Stack className="loading-state-animation" gap={4}>
        <LoadingStatus label={props.label} />
        {props.children}
      </Stack>
    );
  }

  return (
    <Stack className="loading-state-animation" gap={4}>
      <LoadingStatus label={props.label} />
      {ROWS.map((index) =>
        props.layout === "list" ? (
          <Cluster as="span" gap={4} justify="between" key={index} wrap={false}>
            <Stack as="span" className="min-w-0 grow" gap={1}>
              <Skeleton shape="text" width="md" />
              <Skeleton shape="caption" width="lg" />
            </Stack>
            <Skeleton shape="control-sm" width="xs" />
          </Cluster>
        ) : (
          <Stack as="span" gap={1.5} key={index}>
            <Skeleton shape="text" width="sm" />
            <Skeleton shape="control" width="full" />
          </Stack>
        ),
      )}
    </Stack>
  );
};
