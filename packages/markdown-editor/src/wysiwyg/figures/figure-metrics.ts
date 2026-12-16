import type { BlockContext } from "../blocks/block-context";
import { blockLayout } from "../blocks/block-layout";
import type { Widths } from "../content-width";

/** 引用と箇条書きの字下げを除いた、画像を描ける幅。 */
export const figureWidth = (context: BlockContext, sizes: Widths): number => {
  const { quotes, items } = blockLayout(context).inset;

  return Math.max(
    0,
    sizes.width - quotes * sizes.quoteIndent - items * sizes.listIndent,
  );
};

/** 画像の高さを決める値(px)。 */
export type FigureSizes = {
  /** 本文の幅。 */
  readonly contentWidth: number;
  /** 画像の高さの上限。 */
  readonly maxHeight: number;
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

/** 画像を、本文の幅と高さの上限に収めて描いたときの、余白を含む高さを返す。 */
export const figureHeight = (
  { height, width }: ImageSize,
  { contentWidth, maxHeight, padding }: FigureSizes,
): number =>
  width <= 0
    ? padding
    : padding +
      Math.min((Math.min(width, contentWidth) * height) / width, maxHeight);
