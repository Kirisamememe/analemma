import type { ReactNode } from "react";

/** 確認に出す画像に渡す値。 */
type Props = {
  /** 画像の URL。 */
  src: string;
  /** 画像の srcset。 */
  srcSet: string;
  /** 代替テキスト。 */
  alt: string;
};

/** 前後を見比べるための、切り抜かない画像。 */
export const ReviewImage = ({ src, srcSet, alt }: Props): ReactNode => (
  <img
    alt={alt}
    className="max-h-48 max-w-full rounded-xs"
    sizes="280px"
    src={src}
    srcSet={srcSet}
  />
);
