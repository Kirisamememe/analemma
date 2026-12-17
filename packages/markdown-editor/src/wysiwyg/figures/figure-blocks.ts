import { syntaxTree } from "@codemirror/language";
import {
  type EditorState,
  type Extension,
  StateField,
  type Transaction,
} from "@codemirror/state";
import { Decoration, type DecorationSet, EditorView } from "@codemirror/view";

import {
  FIGURE_MAX_HEIGHT,
  FIGURE_PADDING_TOP,
} from "@analemma/markdown-theme";

import { pxAt } from "../../theme-values";
import { blocksOf } from "../blocks/block-context";
import { contentWidth, measuredContentWidth } from "../content-width";
import { definitions } from "../looks/definitions";
import { measuredRootFontSize, rootFontSize } from "../root-font-size";
import { directiveDrawings } from "./directive-drawings";
import { figureWidth } from "./figure-metrics";
import { type Figure, figureOf } from "./figure-plan";
import { figureWidget } from "./figure-widget";

const FIGURES = new Set(["Paragraph", "Task", "LeafDirective"]);

/** 行の上に画像を描く記法を集める。 */
export const planFigures = (state: EditorState): Figure[] => {
  const source = {
    state,
    definitions: state.field(definitions),
    drawings: state.field(directiveDrawings),
  };

  return blocksOf(state, FIGURES).flatMap(
    (node) => figureOf(node, source) ?? [],
  );
};

const build = (state: EditorState): DecorationSet => {
  const widths = state.field(contentWidth);
  const root = state.field(rootFontSize);
  const padding = pxAt(FIGURE_PADDING_TOP, root);
  const maxHeight = pxAt(FIGURE_MAX_HEIGHT, root);

  return Decoration.set(
    planFigures(state).map((figure) =>
      Decoration.widget({
        widget: figureWidget(figure, {
          padding,
          maxHeight,
          contentWidth: figureWidth(figure.context, widths),
        }),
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
