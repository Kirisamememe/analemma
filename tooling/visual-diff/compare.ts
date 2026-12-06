import pixelmatch from "pixelmatch";
import { PNG } from "pngjs";

/** PNG の幅と高さ。 */
export type ImageDimensions = {
  /** 幅(px)。 */
  readonly width: number;
  /** 高さ(px)。 */
  readonly height: number;
};

/** 寸法の違いの記録。 */
export type SizeMismatch = {
  /** 比較元の寸法。 */
  readonly base: ImageDimensions;
  /** 比較先の寸法。 */
  readonly head: ImageDimensions;
};

/** PNG 比較の入力。 */
export type PngDiffInput = {
  /** 比較元の PNG バッファ。 */
  readonly base: Buffer;
  /** 比較先の PNG バッファ。 */
  readonly head: Buffer;
  /** pixelmatch の色のしきい値(0〜1)。 */
  readonly threshold: number;
};

/** PNG 比較の結果。 */
export type PngDiffResult = {
  /** 差分があったピクセル数。 */
  readonly diffPixels: number;
  /** 比較対象の総ピクセル数。 */
  readonly totalPixels: number;
  /** 寸法が違うときの詳細。 */
  readonly sizeMismatch: SizeMismatch | undefined;
  /** 差分を可視化した PNG。 */
  readonly diffPng: Buffer | undefined;
};

type PadInput = {
  /** 元の PNG。 */
  readonly source: PNG;
  /** 揃える幅。 */
  readonly width: number;
  /** 揃える高さ。 */
  readonly height: number;
};

const padToSize = ({ source, width, height }: PadInput): PNG => {
  if (source.width === width && source.height === height) {
    return source;
  }

  const canvas = new PNG({ width, height, fill: true });
  PNG.bitblt(source, canvas, 0, 0, source.width, source.height, 0, 0);

  return canvas;
};

/** 2つの PNG をピクセル単位で比べる。 */
export const comparePng = ({
  base,
  head,
  threshold,
}: PngDiffInput): PngDiffResult => {
  const basePng = PNG.sync.read(base);
  const headPng = PNG.sync.read(head);

  const sameSize =
    basePng.width === headPng.width && basePng.height === headPng.height;

  const width = Math.max(basePng.width, headPng.width);
  const height = Math.max(basePng.height, headPng.height);
  const alignedBase = padToSize({ source: basePng, width, height });
  const alignedHead = padToSize({ source: headPng, width, height });
  const diff = new PNG({ width, height });

  const diffPixels = pixelmatch(
    alignedBase.data,
    alignedHead.data,
    diff.data,
    width,
    height,
    { threshold, includeAA: false },
  );

  const sizeMismatch = sameSize
    ? undefined
    : {
        base: { width: basePng.width, height: basePng.height },
        head: { width: headPng.width, height: headPng.height },
      };

  const hasDiff = diffPixels > 0 || sizeMismatch !== undefined;

  return {
    diffPixels,
    totalPixels: width * height,
    sizeMismatch,
    diffPng: hasDiff ? PNG.sync.write(diff) : undefined,
  };
};
