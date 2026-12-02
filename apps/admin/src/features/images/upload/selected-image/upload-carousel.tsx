import type { ReactNode } from "react";

import { UploadProgress } from "./upload-progress";

import { ImageCarousel } from "@/features/images/ui/upload/image-carousel";
import type { ImageUpload } from "@/features/images/upload/logic/image-uploads";
import { useTranslate } from "@/i18n/use-translate";

/** 送る画像のカルーセルに渡す値。 */
type UploadCarouselProps = {
  /** 選択中の画像の状態と操作。 */
  children?: ReactNode;
  /** 送る画像の一覧。 */
  uploads: readonly ImageUpload[];
  /** 編集中の画像の番号。 */
  selectedId: number;
  /** 編集する画像を選ぶ関数。 */
  onSelect: (id: number) => void;
};

/** まとめて送る画像から編集する1枚を選ぶ欄。 */
export const UploadCarousel = ({
  children,
  uploads,
  selectedId,
  onSelect,
}: UploadCarouselProps): ReactNode => {
  const t = useTranslate();

  const images = uploads.map(({ id, file, previewUrl, status, progress }) => ({
    id,
    name: file.name,
    source: file,
    previewUrl,
    overlay: status === "sending" && progress && (
      <UploadProgress
        progress={progress}
        label={t("imageUpload.uploadingFile", { name: file.name })}
      />
    ),
  }));

  return (
    <ImageCarousel
      images={images}
      selectedId={selectedId}
      onSelect={onSelect}
      label={t("imageUpload.selectImage")}
      previous={t("imageUpload.previousImage")}
      next={t("imageUpload.nextImage")}
      missing={t("imageUpload.noPreview")}
      position={(current, total) =>
        t("imageUpload.position", { current, total })
      }
    >
      {children}
    </ImageCarousel>
  );
};
