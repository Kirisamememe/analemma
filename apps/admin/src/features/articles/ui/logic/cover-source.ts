import {
  type DeliveryImages,
  toSrcSet,
} from "@/components/images/logic/delivery-image";
import type { ArticleSummary } from "@/features/articles/queries/articles-query";

/** カバーの img に渡す、一番小さな画像と、幅の違う候補。 */
export type CoverSource = {
  /** 一番幅の小さな配信用の画像(src と縦横の大きさに使う)。 */
  readonly smallest: DeliveryImages[number];
  /** img の srcset。 */
  readonly srcSet: string;
};

/** 記事のカバーから、img に渡す画像を選ぶ(配信用の画像が無ければ undefined)。 */
export const coverSourceOf = (
  cover: ArticleSummary["cover"],
): CoverSource | undefined => {
  if (cover === null) return undefined;

  const [smallest] = cover.deliveryImages;

  return smallest === undefined
    ? undefined
    : { smallest, srcSet: toSrcSet(cover.deliveryImages) };
};
