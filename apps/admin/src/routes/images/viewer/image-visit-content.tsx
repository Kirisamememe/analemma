import {
  useNavigate,
  useParams,
  useRouter,
  useSearch,
} from "@tanstack/react-router";
import { type ReactNode, use, useState } from "react";
import { useTranslation } from "react-i18next";

import { Notice } from "@analemma/ui/primitives/notice";
import { Heading } from "@analemma/ui/typography";

import { ImageViewerContext } from "./image-viewer-context";

import { RefreshFailureNotice } from "@/components/states/refresh-failure-notice";
import { ErrorState } from "@/components/states/ui/error-state";
import {
  type ImageNeighbors,
  useImageNeighbors,
} from "@/features/images/detail/hooks/use-image-neighbors";
import { ImageDetail } from "@/features/images/detail/image-detail";
import { ImageTagEditor } from "@/features/images/tags/image-tag-editor";
import type { Neighbor } from "@/features/images/ui/viewer/image-viewer";
import { ViewerLoading } from "@/features/images/ui/viewer/viewer-loading";
import { ViewerMessage } from "@/features/images/ui/viewer/viewer-message";
import { IMAGE_QUERY_KEY } from "@/queries/image-query";

const QUERY_KEYS = [IMAGE_QUERY_KEY];

/** 表示中の画像と情報、前後へのリンク、読み込みと失敗の知らせ。 */
export const ImageVisitContent = (): ReactNode => {
  const state = use(ImageViewerContext);

  const id = useParams({
    from: "/images/$id",
    select: (params) => params.id.toLowerCase(),
  });

  const { t } = useTranslation();
  const navigate = useNavigate();
  const router = useRouter();
  const search = useSearch({ from: "/images/$id" });

  const currentNeighbors = useImageNeighbors(id, {
    options: search,
    shown: state?.shown,
  });

  const canMove =
    state?.shown?.id === id &&
    state.query._tag === "Loaded" &&
    currentNeighbors !== undefined;

  const neighbor = (
    side: "previous" | "next",
    target: string | undefined,
  ): Neighbor | undefined =>
    target === undefined
      ? undefined
      : {
          href: router.buildLocation({
            to: "/images/$id",
            params: { id: target },
            search,
          }).href,
          disabled: !canMove,
          label: t(
            side === "next" ? "imageDetail.next" : "imageDetail.previous",
          ),
        };

  const [lastLinks, setLastLinks] = useState<
    Pick<ImageNeighbors, "previous" | "next"> & {
      /** 前後の行き先を取得した画像の ID。 */
      id: string;
      /** この画像を開いたときの向き。 */
      direction: "previous" | "next" | undefined;
    }
  >();

  const sides = ["previous", "next"] as const;

  const direction =
    lastLinks?.id === id
      ? lastLinks.direction
      : sides.find((side) => lastLinks?.[side] === id);

  if (state === undefined) return null;

  const { shown, pending, query, settle } = state;

  const neighbors = canMove ? currentNeighbors : lastLinks;
  const failure = canMove ? currentNeighbors.failure : undefined;

  if (
    canMove &&
    (lastLinks?.id !== id ||
      currentNeighbors.next !== lastLinks.next ||
      currentNeighbors.previous !== lastLinks.previous)
  ) {
    setLastLinks({
      id,
      direction,
      next: currentNeighbors.next,
      previous: currentNeighbors.previous,
    });
  }

  const waiting = () => {
    if (query._tag === "Failed") return undefined;

    if (shown?.id !== id) return t("imageViewer.loading");

    if (query._tag === "Loading") return t("imageDetail.loadingInfo");

    if (currentNeighbors === undefined) {
      return t("imageDetail.loadingNeighbors");
    }

    return undefined;
  };

  const error =
    query._tag === "Failed" ? (
      <ErrorState
        isRetrying={query.isRetrying}
        layout={shown === undefined ? "screen" : "inline"}
        level={shown === undefined ? 1 : 2}
        onRetry={query.retry}
        title={t("imageDetail.loadFailed")}
      />
    ) : undefined;

  const navigationError = failure && (
    <ErrorState
      layout="inline"
      level={2}
      isRetrying={failure.isRetrying}
      onRetry={failure.retry}
      title={t("imageDetail.neighborsFailed")}
    />
  );

  const shownDirection = shown?.id === id ? direction : undefined;
  const empty = shown === undefined ? query._tag : undefined; // 画像を出せていないときの、取得の状態

  return (
    <>
      {shown !== undefined && (
        <ImageDetail
          notices={
            <>
              <RefreshFailureNotice keys={QUERY_KEYS} />
              {navigationError}
            </>
          }
          image={shown}
          tags={
            <ImageTagEditor
              key={shown.id}
              target={{ imageId: shown.id }}
              selected={shown.tags}
              isReadOnly={shown.id !== id}
            />
          }
          error={error}
          pending={pending}
          waiting={waiting()}
          direction={shownDirection}
          onSettled={settle}
          next={neighbor("next", neighbors?.next)}
          previous={neighbor("previous", neighbors?.previous)}
          onMove={(href) => {
            void navigate({ href });
          }}
        />
      )}
      {empty === "Loading" && (
        <ViewerLoading label={t("imageDetail.loading")} />
      )}
      {empty === "Failed" && <ViewerMessage>{error}</ViewerMessage>}
      {empty === "Loaded" && (
        <ViewerMessage>
          <Notice tone="warning">
            <Heading level={1} variant="section">
              {t("imageDetail.gone")}
            </Heading>
          </Notice>
        </ViewerMessage>
      )}
    </>
  );
};
