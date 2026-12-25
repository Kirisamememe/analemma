import { memo, type ReactNode } from "react";

import { toImageStatusView } from "../logic/image-status";
import { ImageTile } from "../ui/image-tile";
import type { GalleryOptions } from "./gallery-options";

import { useSharedApiData } from "@/api/server-state/use-shared-api-data";
import { formatLocalDate } from "@/i18n/format-date-time";
import { useLocale, useTranslate } from "@/i18n/use-translate";
import type { ImageSummary } from "@/queries/images-query";

/** 一覧の1枚のタイルに渡す値。 */
type Props = GalleryOptions & {
  /** 表示する画像。 */
  image: ImageSummary;
};

const GalleryImageContent = ({
  image: received,
  imageHref,
  singleChoice,
  renderChoice,
}: Props): ReactNode => {
  const image = useSharedApiData(received);
  const t = useTranslate();
  const locale = useLocale();
  const status = toImageStatusView(image.status);
  const names = image.tags.map((tag) => tag.name);

  const badge =
    status.badge === undefined
      ? undefined
      : { label: t(status.badge), tone: status.tone };

  const date =
    image.takenAt === null ? undefined : formatLocalDate(locale, image.takenAt);

  const common = {
    alt: image.alt,
    badge,
    date,
    images: image.deliveryImages,
    isPending: status.isPending,
    missing: t(status.missing),
    title: image.title,
    untitled: t("images.untitled"),
  };

  if (imageHref !== undefined) {
    return (
      <ImageTile {...common} href={imageHref(image.id)} tagNames={names} />
    );
  }

  return (
    <ImageTile
      {...common}
      choice={renderChoice?.(image)}
      singleChoice={singleChoice}
    />
  );
};

/** 画像の状態と日付を添えた、一覧の1枚のタイル。 */
export const GalleryImage = memo(GalleryImageContent);
