import type { ReactNode } from "react";

import { ImageInfo } from "./image-info";

import type { ApiOutputs } from "@/api/api-types";
import { toImageStatusView } from "@/components/images/logic/image-status";
import {
  ImageViewer,
  type Neighbor,
} from "@/features/images/ui/viewer/image-viewer";
import { useTranslate } from "@/i18n/use-translate";

type Image = ApiOutputs["admin"]["images"]["get"];

/** 画像を見る画面に渡す値。 */
type ImageDetailProps = {
  /** 前後の画像の取得に失敗したときの案内。 */
  navigationError?: ReactNode;
  /** 撮影の情報の下に置くタグの選択欄。 */
  tags?: ReactNode;
  /** 画像を取り直せなかったときの表示。 */
  error?: ReactNode;
  /** 見る画像。 */
  image: Image;
  /** 読み込んでいる次の画像。 */
  pending?: Image | undefined;
  /** 画像や情報の取得を待つ間の案内。 */
  waiting?: string | undefined;
  /** 画像を送った向き。 */
  direction?: "previous" | "next" | undefined;
  /** 次の画像を表示する準備が整ったときに呼ぶ関数。 */
  onSettled?: ((id: string) => void) | undefined;
  /** 前の画像を見る画面(無ければ undefined)。 */
  previous: Neighbor | undefined;
  /** 次の画像を見る画面(無ければ undefined)。 */
  next: Neighbor | undefined;
  /** 前後の画像を見る画面に移る関数(スワイプで移るとき)。 */
  onMove: (href: string) => void;
};

/** 1枚の画像を大きく出し、その情報を添える。 */
export const ImageDetail = ({
  image,
  navigationError,
  tags,
  error,
  pending,
  waiting,
  direction,
  onSettled,
  previous,
  next,
  onMove,
}: ImageDetailProps): ReactNode => {
  const t = useTranslate();
  const status = toImageStatusView(image.status);

  const altFor = (photo: Image) =>
    photo.alt ?? photo.title ?? t("imageDetail.untitled");

  const swipe = (side: "previous" | "next"): void => {
    const target = side === "previous" ? previous : next;

    if (target !== undefined && target.disabled !== true) onMove(target.href);
  };

  return (
    <ImageViewer
      photoId={image.id}
      alt={altFor(image)}
      pending={
        pending === undefined
          ? undefined
          : {
              id: pending.id,
              images: pending.deliveryImages,
              alt: altFor(pending),
            }
      }
      direction={direction}
      waiting={waiting}
      onSettled={onSettled}
      images={image.deliveryImages}
      isPending={status.isPending}
      missing={t(status.detail)}
      next={next}
      onSwipe={swipe}
      previous={previous}
    >
      <ImageInfo
        navigationError={navigationError}
        title={image.title}
        description={image.description}
        alt={image.alt}
        status={image.status}
        createdAt={image.createdAt}
        takenAt={image.takenAt}
        takenAtOffset={image.takenAtOffset}
        camera={image.camera}
        lens={image.lens}
        focalLength={image.focalLength}
        fNumber={image.fNumber}
        exposureTime={image.exposureTime}
        iso={image.iso}
      />
      {tags}
      {error}
    </ImageViewer>
  );
};
