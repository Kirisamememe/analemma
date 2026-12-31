import type { Element, ElementContent } from "hast";

import type { DirectiveDefinition } from "@analemma/markdown-html";
import {
  type DirectiveFault,
  type DirectiveSyntax,
  type DirectiveUse,
  MISSING_DIRECTIVE_ATTRIBUTE,
  UNKNOWN_DIRECTIVE_ATTRIBUTE,
} from "@analemma/markdown-parser";

/** 画像の directive の名前。 */
export const IMAGE_DIRECTIVE = "image";

/** 画像の一覧に、ID の画像が無いことを表す、誤りのコード。 */
export const IMAGE_NOT_FOUND = "image-not-found";

/** 幅ごとに用意した、画像の候補。 */
export type MarkdownImageSource = {
  /** 画像の URL。 */
  readonly url: string;
  /** 幅(px)。 */
  readonly width: number;
};

/** 画像の directive が描く画像。 */
export type MarkdownImage = {
  /** 画像の URL。 */
  readonly src: string;
  /** 幅(px)。 */
  readonly width: number;
  /** 高さ(px)。 */
  readonly height: number;
  /** alt。 */
  readonly alt: string;
  /** 幅ごとに用意した、画像の候補。 */
  readonly sources?: readonly MarkdownImageSource[];
};

/** 画像と、`[ ]` の中の HTML の構文木から、画像の directive の場所に置く要素を作る関数。 */
export type ImageRender = (
  image: MarkdownImage,
  caption: readonly ElementContent[],
) => readonly ElementContent[];

/** `imageFigure` に渡す設定。 */
export type ImageFigureOptions = {
  /** img の `sizes` に書く値。 */
  readonly sizes?: string;
};

/** `imageDirective` に渡す設定。 */
export type ImageDirectiveOptions = {
  /** 画像の ID から引ける、画像の一覧。 */
  readonly images: ReadonlyMap<string, MarkdownImage>;
  /** 一覧に無い画像の代わりに描く画像。 */
  readonly missing: MarkdownImage;
  /** 画像の directive の場所に置く要素を作る関数。 */
  readonly render?: ImageRender;
};

const ID = "id";

/** 画像の directive から、画像の ID を読む。 */
export const imageIdOf = ({ attributes }: DirectiveUse): string =>
  attributes[ID] ?? "";

/** 画像の directive の属性を検査し、誤りを返す。 */
export const checkImage = ({ attributes }: DirectiveUse): DirectiveFault[] => [
  ...(attributes[ID] === undefined || attributes[ID] === ""
    ? [
        {
          code: MISSING_DIRECTIVE_ATTRIBUTE,
          values: { name: IMAGE_DIRECTIVE, attribute: ID },
        },
      ]
    : []),
  ...Object.keys(attributes)
    .filter((attribute) => attribute !== ID)
    .map((attribute) => ({
      code: UNKNOWN_DIRECTIVE_ATTRIBUTE,
      values: { name: IMAGE_DIRECTIVE, attribute },
    })),
];

const imageElement = (
  { alt, height, sources = [], src, width }: MarkdownImage,
  sizes: string | undefined,
): Element => ({
  type: "element",
  tagName: "img",
  properties: {
    src,
    srcSet:
      sources.length === 0
        ? undefined
        : sources
            .map((source) => `${source.url} ${String(source.width)}w`)
            .join(", "),
    sizes: sources.length === 0 ? undefined : sizes,
    width,
    height,
    alt,
    loading: "lazy",
    decoding: "async",
  },
  children: [],
});

const captionElements = (caption: readonly ElementContent[]): Element[] =>
  caption.length === 0
    ? []
    : [
        {
          type: "element",
          tagName: "figcaption",
          properties: {},
          children: [...caption],
        },
      ];

/** 画像を figure の中の img にし、`[ ]` の中を figcaption にする関数を作る。 */
export const imageFigure =
  ({ sizes }: ImageFigureOptions = {}): ImageRender =>
  (image, caption) => [
    {
      type: "element",
      tagName: "figure",
      properties: {},
      children: [imageElement(image, sizes), ...captionElements(caption)],
    },
  ];

/** 画像の directive(`::image[キャプション]{#画像のID}`)の構文の定義。 */
export const imageSyntax: DirectiveSyntax = {
  name: IMAGE_DIRECTIVE,
  check: checkImage,
};

/** 画像の directive(`::image[キャプション]{#画像のID}`)の定義を作る。 */
export const imageDirective = ({
  images,
  missing,
  render = imageFigure(),
}: ImageDirectiveOptions): DirectiveDefinition => ({
  ...imageSyntax,
  resolve: (use) => {
    const id = imageIdOf(use);
    const image = images.get(id);

    return image === undefined
      ? {
          render: (caption) => render(missing, caption),
          fault: { code: IMAGE_NOT_FOUND, values: { id } },
        }
      : { render: (caption) => render(image, caption) };
  },
});
