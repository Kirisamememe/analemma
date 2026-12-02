import type { DirectiveUse } from "@analemma/markdown-parser";

import {
  IMAGE_DIRECTIVE,
  type MarkdownImage,
  checkImage,
  imageIdOf,
} from "./image-directive";

/** `imageDrawing` に渡す設定。 */
export type ImageDrawingOptions = {
  /** 画像の ID から引ける、画像の一覧。 */
  readonly images: ReadonlyMap<string, MarkdownImage>;
};

/** WYSIWYG エディタに渡す、画像の directive の描き方。 */
export type ImageDrawing = {
  /** directive の名前。 */
  readonly name: string;
  /** directive から、行の上に描く画像を引く。 */
  readonly figure: (use: DirectiveUse) => MarkdownImage | undefined;
};

/** WYSIWYG エディタに渡す、画像の directive の描き方を作る。 */
export const imageDrawing = ({
  images,
}: ImageDrawingOptions): ImageDrawing => ({
  name: IMAGE_DIRECTIVE,
  figure: (use) =>
    checkImage(use).length === 0 ? images.get(imageIdOf(use)) : undefined,
});
