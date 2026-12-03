import type { EditorState } from "@codemirror/state";
import type { SyntaxNode } from "@lezer/common";

import { directImage } from "@analemma/markdown-parser";
import {
  type Definitions,
  directiveHeader,
} from "@analemma/markdown-parser/syntax";

import { blockContext, type BlockContext } from "../blocks/block-context";
import type { DirectiveDrawing, FigureImage } from "./directive-drawings";

/** 本文の行の上に描く画像と、その記法の範囲。 */
export type Figure = FigureImage & {
  /** 画像の外側の引用と箇条書き。 */
  readonly context: BlockContext;
  /** 行の初めから記法までの文字数。 */
  readonly offset: number;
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

type ImageSpan = Omit<Figure, "context" | "offset">;

const directiveFigure = (
  node: SyntaxNode,
  { drawings, state }: FigureSource,
): ImageSpan | undefined => {
  const use = directiveHeader(node, (from, to) => state.sliceDoc(from, to));

  const image = drawings
    .find((drawing) => drawing.name === use.name)
    ?.figure(use);

  return image === undefined
    ? undefined
    : { ...image, from: node.from, to: node.to };
};

const BLANK = /^[\t ]*$/v;

const paragraphFigure = (
  node: SyntaxNode,
  { state, definitions }: FigureSource,
): ImageSpan | undefined => {
  const task = node.name === "Task" ? node.getChild("TaskMarker") : null;
  const child = task ? task.nextSibling : node.firstChild;

  if (
    child?.name !== "Image" ||
    (task
      ? !BLANK.test(state.sliceDoc(task.to, child.from))
      : child.from !== node.from) ||
    !BLANK.test(state.sliceDoc(child.to, node.to))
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
    : { from: child.from, to: node.to, src: image.url, alt: image.alt ?? "" };
};

/** ブロックのノードから、行の上に描く画像を読む。 */
export const figureOf = (
  node: SyntaxNode,
  source: FigureSource,
): Figure | undefined => {
  const image =
    node.name === "LeafDirective"
      ? directiveFigure(node, source)
      : node.name === "Paragraph" || node.name === "Task"
        ? paragraphFigure(node, source)
        : undefined;

  if (!image) {
    return undefined;
  }

  const context = blockContext(node, source.state);
  const offset = image.from - source.state.doc.lineAt(image.from).from;

  return context && { ...image, context, offset };
};
