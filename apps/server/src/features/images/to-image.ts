import {
  type ContractOutputs,
  MISSING_IMAGE,
  type PublishedImageValue,
} from "@analemma/contract";

import { toDeliveryImagePath } from "@/features/images/delivery/delivery-image-path";
import type { DeliveryImageRow } from "@/features/images/queries/delivery-images.query";
import {
  type ImageRow,
  isPublished,
} from "@/features/images/queries/images.query";

/** 管理画面に返す画像。 */
export type AdminImage = ContractOutputs["admin"]["images"]["get"];

const MINUTES_PER_HOUR = 60;

const twoDigits = (value: number): string => String(value).padStart(2, "0");

const toOffset = (minutes: number): string => {
  const absolute = Math.abs(minutes);

  return `${minutes < 0 ? "-" : "+"}${twoDigits(Math.trunc(absolute / MINUTES_PER_HOUR))}:${twoDigits(absolute % MINUTES_PER_HOUR)}`;
};

const toImageDetails = (row: ImageRow) => ({
  id: row.id,
  title: row.title,
  description: row.description,
  alt: row.alt,
  takenAt: row.takenAt?.replace(" ", "T") ?? null,
  takenAtOffset:
    row.takenAtOffsetMinutes === null
      ? null
      : toOffset(row.takenAtOffsetMinutes),
  camera: row.camera,
  lens: row.lens,
  focalLength: row.focalLength,
  fNumber: row.fNumber,
  exposureTime: row.exposureTime,
  iso: row.iso,
});

const toDeliveryImages = (rows: readonly DeliveryImageRow[], origin?: string) =>
  rows
    .toSorted((a, b) => a.width - b.width)
    .map(({ width, height, imageId }) => {
      const path = toDeliveryImagePath(imageId, width);
      return {
        width,
        height,
        url: origin === undefined ? path : new URL(path, origin).href,
      };
    });

/** 公開サイトに返す画像。 */
export type PublishedImage = ContractOutputs["public"]["images"]["get"];

/** 画像の行と、幅ごとの配信用の画像の行を結合した行。 */
export type ImageWithDelivery = {
  /** 画像の行。 */
  readonly image: ImageRow;
  /** 配信用の画像の行か、配信用の画像が無いことを表す null。 */
  readonly deliveryImage: DeliveryImageRow | null;
};

/** 1枚の画像と幅ごとの配信用の画像を、公開サイトに返す形にする。 */
export const toPublishedImage = (
  rows: readonly ImageWithDelivery[],
  origin: string,
): PublishedImage | undefined => {
  const image = rows[0]?.image;

  if (image === undefined || !isPublished(image)) return undefined;

  const deliveries = rows.flatMap(({ deliveryImage }) => deliveryImage ?? []);

  return {
    ...toImageDetails(image),
    deliveryImages: toDeliveryImages(deliveries, origin),
  };
};

/** 複数の画像の結合した行から、公開中の画像を ID で引ける Map を作る。 */
export const toPublishedImagesById = (
  rows: readonly ImageWithDelivery[],
  origin: string,
): ReadonlyMap<string, PublishedImage> => {
  const imageById = new Map<string, PublishedImage>();

  for (const [id, imageRows] of Map.groupBy(rows, ({ image }) => image.id)) {
    const published = toPublishedImage(imageRows, origin);

    if (published !== undefined) {
      imageById.set(id, published);
    }
  }

  return imageById;
};

/** 引いた公開中の画像を、取得できたかを判別できる画像のフィールドの値にする。 */
export const toPublishedImageValue = (
  image: PublishedImage | undefined,
): PublishedImageValue =>
  image === undefined ? { available: false } : { available: true, image };

/** 本文の画像を出せないときに代わりに出す画像を、公開サイトに返す形にする。 */
export const toMissingImage = (origin: string) => {
  const { path, width, height } = MISSING_IMAGE;

  return { url: new URL(path, origin).href, width, height };
};

type ImageRelations = {
  /** 画像の幅ごとの配信用の画像。 */
  readonly deliveryImages: readonly DeliveryImageRow[];
  /** 管理画面で決めた順に並べたタグ。 */
  readonly tags: AdminImage["tags"];
};

/** 配信用の画像の行を、管理画面に返す幅の昇順の配列にする。 */
export const toAdminDeliveryImages = (rows: readonly DeliveryImageRow[]) =>
  toDeliveryImages(rows);

/** 画像の行を管理画面に返す形にする。 */
export const toAdminImage = (
  row: ImageRow,
  relations: ImageRelations | undefined,
): AdminImage => ({
  ...toImageDetails(row),
  deliveryImages: toAdminDeliveryImages(relations?.deliveryImages ?? []),
  tags: relations?.tags ?? [],
  status: row.status,
  publishedAt: row.publishedAt?.toISOString() ?? null,
  createdAt: row.createdAt.toISOString(),
  updatedAt: row.updatedAt.toISOString(),
});
