import { memo, type ReactNode, type Ref } from "react";

import { toImageStatusView } from "../logic/image-status";
import { ImageTile } from "../ui/image-tile";
import type { GalleryOptions } from "./gallery-options";

import { useSharedApiData } from "@/api/server-state/use-shared-api-data";
import { formatLocalDate } from "@/i18n/format-date-time";
import { useLocale, useTranslate } from "@/i18n/use-translate";
import type { ImageSummary } from "@/queries/images-query";

/** 一覧の1枚のタイルに渡す値。 */
type GalleryImageProps = GalleryOptions & {
  /** 変換中のタイルの focus を控える ref。 */
  tileRef?: Ref<HTMLLIElement> | undefined;
  /** 表示する画像。 */
  image: ImageSummary;
  /** ページの最初の画像か。 */
  first: boolean;
  /** ページの番号。 */
  pageIndex: number;
  /** ページを読み込んだ後の focus の移動先。 */
  onFirstLink: (page: number, element: HTMLElement | null) => void;
};

const GalleryImageContent = ({
  image: received,
  tileRef,
  first,
  pageIndex,
  onFirstLink,
  imageHref,
  singleChoice,
  renderChoice,
}: GalleryImageProps): ReactNode => {
  const image = useSharedApiData(received);
  const t = useTranslate();
  const locale = useLocale();
  const status = toImageStatusView(image.status);
  const names = image.tags.map((tag) => tag.name);

  const focusFirst = (element: HTMLElement | null) => {
    if (element !== null && !element.matches(":disabled")) {
      onFirstLink(pageIndex, element);
    }
  };

  return (
    <ImageTile
      tileRef={tileRef}
      singleChoice={singleChoice}
      alt={image.alt}
      badge={status.badge === undefined ? undefined : t(status.badge)}
      badgeTone={status.tone}
      isPending={status.isPending}
      date={
        image.takenAt === null
          ? undefined
          : formatLocalDate(locale, image.takenAt)
      }
      href={imageHref?.(image.id)}
      tagNames={imageHref === undefined ? undefined : names}
      choice={renderChoice?.(image, focusFirst)}
      images={image.deliveryImages}
      linkRef={first ? focusFirst : undefined}
      missing={t(status.missing)}
      title={image.title}
      untitled={t("images.untitled")}
    />
  );
};

/** 画像の状態と日付を添えた、一覧の1枚のタイル。 */
export const GalleryImage = memo(GalleryImageContent);
