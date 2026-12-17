import type { ReactNode } from "react";

import {
  type DeliveryImages,
  toSrcSet,
} from "@/components/images/logic/delivery-image";

/** プレビューのカバーに渡す値。 */
type Props = {
  /** 配信用の画像のうち、大きさを決めるもの。 */
  image: DeliveryImages[number];
  /** 幅の違う候補。 */
  candidates: DeliveryImages;
  /** 代替テキスト。 */
  alt: string;
};

/** 記事を読む幅に合わせて出すカバー。 */
export const ArticlePreviewCover = ({
  image: { url, width, height },
  candidates,
  alt,
}: Props): ReactNode => (
  <img
    alt={alt}
    className="h-auto w-full rounded-control"
    decoding="async"
    height={height}
    sizes="(min-width: 42rem) 40rem, 100vw"
    src={url}
    srcSet={toSrcSet(candidates)}
    width={width}
  />
);
