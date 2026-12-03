import { syntaxTree } from "@codemirror/language";
import {
  type EditorState,
  type Extension,
  StateField,
  type Transaction,
} from "@codemirror/state";
import { Decoration, type DecorationSet, EditorView } from "@codemirror/view";
import type { SyntaxNode } from "@lezer/common";

import { FIGURE_PADDING_TOP } from "@analemma/markdown-theme";

import { wholeSyntaxTree } from "../../editor/markdown-language";
import { pxAt } from "../../theme-values";
import { contentWidth, measuredContentWidth } from "../content-width";
import { definitions } from "../looks/definitions";
import { measuredRootFontSize, rootFontSize } from "../root-font-size";
import { directiveDrawings } from "./directive-drawings";
import { type Figure, figureOf } from "./figure-plan";
import { figureWidget } from "./figure-widget";

const siblingsFrom = (node: SyntaxNode | null): SyntaxNode[] => {
  const nodes: SyntaxNode[] = [];

  for (let next = node; next !== null; next = next.nextSibling) {
    nodes.push(next);
  }

  return nodes;
};

/** 本文の一番外にある、行の上に画像を描く記法を集める。 */
export const planFigures = (state: EditorState): Figure[] => {
  const source = {
    state,
    definitions: state.field(definitions),
    drawings: state.field(directiveDrawings),
  };

  return siblingsFrom(wholeSyntaxTree(state).topNode.firstChild).flatMap(
    (node) => figureOf(node, source) ?? [],
  );
};

const build = (state: EditorState): DecorationSet => {
  const sizes = {
    contentWidth: state.field(contentWidth),
    padding: pxAt(FIGURE_PADDING_TOP, state.field(rootFontSize)),
  };

  return Decoration.set(
    planFigures(state).map((figure) =>
      Decoration.widget({
        widget: figureWidget(figure, sizes),
        block: true,
        side: -1,
      }).range(state.doc.lineAt(figure.from).from),
    ),
  );
};

const isUnchanged = ({ startState, state }: Transaction): boolean =>
  startState.field(directiveDrawings) === state.field(directiveDrawings) &&
  startState.field(contentWidth) === state.field(contentWidth) &&
  startState.field(rootFontSize) === state.field(rootFontSize) &&
  syntaxTree(startState) === syntaxTree(state);

const drawnFigures = StateField.define<DecorationSet>({
  create: build,
  update: (value, transaction) =>
    isUnchanged(transaction) ? value : build(transaction.state),
  provide: (field) => EditorView.decorations.from(field),
});

/** WYSIWYG エディタの、画像の記法の行の上に、画像を描く拡張。 */
export const wysiwygFigures = (): Extension => [
  directiveDrawings,
  definitions,
  measuredRootFontSize,
  measuredContentWidth,
  drawnFigures,
];
