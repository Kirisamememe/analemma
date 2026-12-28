import type { AdminImage } from "@/queries/image-query";

/** 本文の画像の directive の行の上に描く画像。 */
export type BodyImage = {
  /** 画像の URL。 */
  readonly src: string;
  /** 幅(px)。 */
  readonly width: number;
  /** 高さ(px)。 */
  readonly height: number;
  /** alt。 */
  readonly alt: string;
};

/** 画像を出せない間に、代わりに描く絵。 */
export type BodyImageStates = {
  /** 無い画像と、配信用の画像が無い画像の絵。 */
  readonly missing: BodyImage;
  /** 読み込み中の絵。 */
  readonly loading: BodyImage;
};

/** 本文に描くのに使う、画像のプロパティ。 */
export type StoredImage = Pick<AdminImage, "id" | "alt" | "deliveryImages">;

const SHARP_WIDTH = 1280; // 本文の幅(約 640px)を、画素の密度が2倍の画面でも粗く見せない幅

/** 管理用 API から読んだ画像(無ければ undefined)から、本文に描く画像か、代わりの絵を選ぶ。 */
export const toBodyImage = (
  image: Omit<StoredImage, "id"> | undefined,
  states: BodyImageStates,
): BodyImage => {
  const chosen =
    image?.deliveryImages.find(({ width }) => width >= SHARP_WIDTH) ??
    image?.deliveryImages.at(-1);

  if (image === undefined || chosen === undefined) return states.missing;

  return {
    src: chosen.url,
    width: chosen.width,
    height: chosen.height,
    alt: image.alt ?? "",
  };
};
