import type { EditorState } from "@codemirror/state";
import type { SyntaxNode } from "@lezer/common";

import type { ImageList } from "./image-list";

/** 本文の行の上に描く画像。 */
export type Figure = {
  /** 画像の記法の範囲の始まり。 */
  readonly from: number;
  /** 画像の記法の範囲の終わり。 */
  readonly to: number;
  /** 画像の URL。 */
  readonly src: string;
  /** alt。 */
  readonly alt: string;
  /** 画像の幅(px)。 */
  readonly width?: number;
  /** 画像の高さ(px)。 */
  readonly height?: number;
};

/** 画像を描く記法を見つけるのに使うもの。 */
export type FigureSource = {
  /** エディタの状態。 */
  readonly state: EditorState;
  /** 画像の ID から引ける、画像の一覧。 */
  readonly images: ImageList;
};

const IMAGE = "image";

const ID =
  /(?:^|[\s\{])(?:#(?<short>[^\s#.\}]+)|id=(?:"(?<double>[^"]*)"|'(?<single>[^']*)'|(?<bare>[^\s"'=<>`\}]+)))/gv;

/** directive の属性から、ID を読む。 */
export const idIn = (attributes: string): string | undefined => {
  const groups = [...attributes.matchAll(ID)].at(-1)?.groups;

  return (
    groups?.["short"] ??
    groups?.["double"] ??
    groups?.["single"] ??
    groups?.["bare"]
  );
};

const directiveFigure = (
  node: SyntaxNode,
  { images, state }: FigureSource,
): Figure | undefined => {
  const name = node.getChild("DirectiveName");
  const attributes = node.getChild("DirectiveAttributes");

  const id =
    name !== null &&
    attributes !== null &&
    state.sliceDoc(name.from, name.to) === IMAGE
      ? idIn(state.sliceDoc(attributes.from, attributes.to))
      : undefined;

  const image = id === undefined ? undefined : images.get(id);

  return image === undefined
    ? undefined
    : {
        from: node.from,
        to: node.to,
        src: image.src,
        alt: image.alt,
        width: image.width,
        height: image.height,
      };
};

const paragraphFigure = (
  node: SyntaxNode,
  { state }: FigureSource,
): Figure | undefined => {
  const image = node.firstChild;
  const url = image?.getChild("URL");
  const [open, close] = image?.getChildren("LinkMark") ?? [];

  return image?.name === "Image" &&
    image.from === node.from &&
    image.to === node.to &&
    url !== null &&
    url !== undefined &&
    open !== undefined &&
    close !== undefined
    ? {
        from: node.from,
        to: node.to,
        src: state.sliceDoc(url.from, url.to),
        alt: state.sliceDoc(open.to, close.from),
      }
    : undefined;
};

/** ブロックのノードから、行の上に描く画像を読む。 */
export const figureOf = (
  node: SyntaxNode,
  source: FigureSource,
): Figure | undefined => {
  if (node.parent?.name !== "Document") {
    return undefined;
  }

  if (node.name === "LeafDirective") {
    return directiveFigure(node, source);
  }

  return node.name === "Paragraph" ? paragraphFigure(node, source) : undefined;
};
