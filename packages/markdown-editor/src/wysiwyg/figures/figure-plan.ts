import type { EditorState } from "@codemirror/state";
import type { SyntaxNode } from "@lezer/common";

import { attributesOf } from "../../syntax/directive-attributes";
import type { DirectiveDrawing, FigureImage } from "./directive-drawings";

/** 本文の行の上に描く画像と、その記法の範囲。 */
export type Figure = FigureImage & {
  /** 画像の記法の範囲の始まり。 */
  readonly from: number;
  /** 画像の記法の範囲の終わり。 */
  readonly to: number;
};

/** 画像を描く記法を見つけるのに使うもの。 */
export type FigureSource = {
  /** エディタの状態。 */
  readonly state: EditorState;
  /** directive の描き方の一覧。 */
  readonly drawings: readonly DirectiveDrawing[];
};

const IMAGE_MARKS = 4;

const directiveFigure = (
  node: SyntaxNode,
  { drawings, state }: FigureSource,
): Figure | undefined => {
  const nameNode = node.getChild("DirectiveName");
  const attributes = node.getChild("DirectiveAttributes");

  const name =
    nameNode === null ? "" : state.sliceDoc(nameNode.from, nameNode.to);

  const image = drawings
    .find((drawing) => drawing.name === name)
    ?.figure({
      name,
      attributes:
        attributes === null
          ? {}
          : attributesOf(state.sliceDoc(attributes.from, attributes.to)),
    });

  return image === undefined
    ? undefined
    : { ...image, from: node.from, to: node.to };
};

const paragraphFigure = (
  node: SyntaxNode,
  { state }: FigureSource,
): Figure | undefined => {
  const image = node.firstChild;
  const marks = image?.getChildren("LinkMark") ?? [];
  const [open, close, start, end] = marks;

  const url = image
    ?.getChildren("URL")
    .find(
      (candidate) =>
        start !== undefined &&
        end !== undefined &&
        candidate.from >= start.to &&
        candidate.to <= end.from,
    );

  return image?.name === "Image" &&
    image.from === node.from &&
    image.to === node.to &&
    marks.length === IMAGE_MARKS &&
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
