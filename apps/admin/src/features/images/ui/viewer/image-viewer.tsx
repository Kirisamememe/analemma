import { type ReactNode, useRef } from "react";

import { VStack } from "@analemma/ui/layout";
import { mediaLayout } from "@analemma/ui/layout/media-layout";
import { merge } from "@analemma/ui/merge";
import { Icon, Spinner } from "@analemma/ui/primitives/graphics";
import { Text } from "@analemma/ui/typography";

import { useImageGestures } from "../hooks/use-image-gestures";
import { imageEnds } from "../logic/image-ends";
import { SideLink } from "./side-link";
import { ViewerImage } from "./viewer-image";
import { ViewerProgress } from "./viewer-progress";

import type { DeliveryImages } from "@/components/images/logic/delivery-image";
import { useTranslate } from "@/i18n/use-translate";

/** 前後の画像へ移るリンク。 */
export type Neighbor = {
  /** 移る先。 */
  readonly href: string;
  /** 次の画像を待っていて、この向きの移動を受け付けないか。 */
  readonly disabled?: boolean;
  /** リンクのアクセシブルな名前。 */
  readonly label: string;
  /** キーボードで移った後に focus を戻すリンク。 */
  readonly attach?: ((element: HTMLAnchorElement | null) => void) | undefined;
  /** キーボードでこのリンクを開くときに呼ぶ関数。 */
  readonly onKeyboardNavigate?: (() => void) | undefined;
};

/** 情報と一緒に表示する前に、読み込んでおく画像。 */
export type PendingImage = {
  /** 画像の ID。 */
  id: string;
  /** 配信用の画像の候補。 */
  images: DeliveryImages;
  /** 画像の代替テキスト。 */
  alt: string;
};

/** 画像を見る画面に渡す値。 */
type Props = {
  /** 表示している画像の ID。 */
  imageId?: string;
  /** 読み込みを待っている画像。 */
  pending?: PendingImage | undefined;
  /** 画像や情報の取得を待つ間の案内。 */
  waiting?: string | undefined;
  /** 画像を送った向き。 */
  direction?: "previous" | "next" | undefined;
  /** 画像を切り替えられるときに呼ぶ関数。 */
  onSettled?: ((id: string) => void) | undefined;
  /** 配信用の画像(幅の昇順)。 */
  images: DeliveryImages;
  /** 画像の alt。 */
  alt: string;
  /** 配信用の画像が無いときに出す文言。 */
  missing: string;
  /** 配信用の画像ができるのを待っているか。 */
  isPending?: boolean | undefined;
  /** 前の画像へのリンク。 */
  previous?: Neighbor | undefined;
  /** 次の画像へのリンク。 */
  next?: Neighbor | undefined;
  /** タッチで左右にスワイプしたときに呼ぶ関数。 */
  onSwipe: (direction: "previous" | "next") => void;
  /** 情報の欄の中身。 */
  children: ReactNode;
};

/** 画像を大きく表示し、画像の情報を添える画面。 */
export const ImageViewer = ({
  imageId,
  pending,
  waiting,
  direction,
  onSettled,
  images,
  alt,
  missing,
  isPending = false,
  previous,
  next,
  onSwipe,
  children,
}: Props): ReactNode => {
  const t = useTranslate();

  const { controlsVisible, handlers } = useImageGestures(onSwipe, {
    imageId,
    disabled: waiting !== undefined,
  });

  const panelImage = useRef<string>(undefined);
  const shown = imageEnds(images);
  const upcoming = pending && imageEnds(pending.images);

  const missingIcon = isPending ? (
    <Spinner />
  ) : (
    <Icon name="image-off" size="xl" />
  );

  const resetScroll = (panel: HTMLElement | null): void => {
    if (panel === null || panelImage.current === imageId) return;

    panelImage.current = imageId;
    panel.scrollTo({ top: 0, behavior: "instant" });
  };

  return (
    <div className={mediaLayout.body()}>
      <div
        className={merge(
          mediaLayout.stage(),
          "group",
          "touch-pan-y touch-pinch-zoom", // 横の動きはスワイプに使い、縦の scroll と拡大は残す
        )}
        onPointerDown={handlers.onPointerDown}
        onPointerUp={handlers.onPointerUp}
        onPointerCancel={handlers.onPointerCancel}
      >
        {shown === undefined ? (
          <VStack
            align="center"
            as="output"
            className={merge(
              "aspect-image w-full justify-center",
              "px-12 text-center text-fg-muted md:w-auto md:max-w-md",
            )}
            gap={2}
          >
            {missingIcon}
            <Text as="span">{missing}</Text>
          </VStack>
        ) : (
          <ViewerImage
            alt={alt}
            images={images}
            key={imageId ?? shown.smallest.url}
            direction={direction}
            largest={shown.largest}
            smallest={shown.smallest}
          />
        )}
        {pending && upcoming && (
          <ViewerImage
            key={pending.id}
            alt={pending.alt}
            images={pending.images}
            largest={upcoming.largest}
            smallest={upcoming.smallest}
            pending
            onSettled={() => onSettled?.(pending.id)}
          />
        )}
        {waiting !== undefined && <ViewerProgress label={waiting} />}
        {previous !== undefined && (
          <SideLink
            controlsVisible={controlsVisible}
            icon="chevron-left"
            neighbor={previous}
            onMove={() => {
              onSwipe("previous");
            }}
            place="previous"
          />
        )}
        {next !== undefined && (
          <SideLink
            controlsVisible={controlsVisible}
            icon="chevron-right"
            neighbor={next}
            onMove={() => {
              onSwipe("next");
            }}
            place="next"
          />
        )}
      </div>
      <aside
        aria-label={t("imageViewer.info")}
        ref={resetScroll}
        className={merge(mediaLayout.panel(), "focus-visible:focus-ring-inset")}
        tabIndex={0}
      >
        {children}
      </aside>
    </div>
  );
};
