import type { EditorState } from "@codemirror/state";
import type { SyntaxNode } from "@lezer/common";

import {
  type Definitions,
  attributesOf,
  directImage,
} from "@analemma/markdown-parser/syntax";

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
  /** 本文にあるリンクと脚注の定義。 */
  readonly definitions: Definitions;
  /** directive の描き方の一覧。 */
  readonly drawings: readonly DirectiveDrawing[];
};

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
  { state, definitions }: FigureSource,
): Figure | undefined => {
  const child = node.firstChild;

  if (
    child?.name !== "Image" ||
    child.from !== node.from ||
    child.to !== node.to
  ) {
    return undefined;
  }

  const image = directImage(child, {
    text: (from, to) => state.sliceDoc(from, to),
    lineStart: (pos) => state.doc.lineAt(pos).from,
    definitions,
  });

  return image === undefined || image.url === ""
    ? undefined
    : { from: node.from, to: node.to, src: image.url, alt: image.alt ?? "" };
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
