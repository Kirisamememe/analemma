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
  /** 一覧に無い画像の所に描く画像。 */
  readonly loading: MarkdownImage;
  /** 描ける書き方なのに、一覧に無かった画像の ID を受け取る関数。 */
  readonly onMissing?: (id: string) => void;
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
  loading,
  onMissing,
}: ImageDrawingOptions): ImageDrawing => ({
  name: IMAGE_DIRECTIVE,
  figure: (use) => {
    if (checkImage(use).length > 0) return undefined;

    const id = imageIdOf(use);
    const image = images.get(id);

    if (image !== undefined) return image;

    onMissing?.(id);

    return loading;
  },
});
