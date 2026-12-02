/** 画像の高さを決める値(px)。 */
export type FigureSizes = {
  /** 本文の幅。 */
  readonly contentWidth: number;
  /** 画像の上の余白。 */
  readonly padding: number;
};

/** 画像の幅と高さ(px)。 */
export type ImageSize = {
  /** 幅。 */
  readonly width: number;
  /** 高さ。 */
  readonly height: number;
};

/** 画像の上の余白の、本文の文字の大きさに対する比率。 */
export const FIGURE_PADDING_RATIO = 0.5;

/** 画像を、本文の幅に収めて描いたときの、余白を含む高さを返す。 */
export const figureHeight = (
  { height, width }: ImageSize,
  { contentWidth, padding }: FigureSizes,
): number =>
  width <= 0
    ? padding
    : padding + (Math.min(width, contentWidth) * height) / width;
