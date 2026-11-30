import type { ReactNode } from "react";

import { Icon } from "@analemma/ui/primitives/graphics";

type ImageThumbnailProps = {
  /** 表示する画像の URL。 */
  src: string | undefined;
  /** 画像の alt。 */
  alt: string | null | undefined;
};

/** 一覧で画像を見分けるための小さな画像。 */
export const ImageThumbnail = ({
  src,
  alt,
}: ImageThumbnailProps): ReactNode => {
  return src === undefined ? (
    <Icon name="image-off" />
  ) : (
    <img
      alt={alt ?? ""}
      className="size-16 shrink-0 rounded-control object-cover"
      loading="lazy"
      src={src}
    />
  );
};
