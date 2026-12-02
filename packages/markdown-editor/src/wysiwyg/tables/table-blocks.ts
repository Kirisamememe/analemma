import { syntaxTree } from "@codemirror/language";
import {
  type EditorState,
  type Extension,
  StateField,
  type Transaction,
} from "@codemirror/state";
import { Decoration, type DecorationSet, EditorView } from "@codemirror/view";

import { wholeSyntaxTree } from "../../editor/markdown-language";
import { focused } from "../focus";
import { fontSize, measuredFontSize } from "../font-size";
import { definitions } from "../looks/definitions";
import { selectionTouches, type Span } from "../looks/planning";
import { tableSizes } from "./table-metrics";
import { tableWidget } from "./table-widget";

/** 部品に置き換えて描く表。 */
export type TableBlock = Span & {
  /** 表の記法。 */
  readonly source: string;
};

/** 本文の一番外にあり、選択が触れていない表を集める。 */
export const planTableBlocks = (
  state: EditorState,
  isFocused: boolean,
): TableBlock[] => {
  const touches = selectionTouches(state, isFocused);

  return wholeSyntaxTree(state)
    .topNode.getChildren("Table")
    .map((node) => ({
      from: state.doc.lineAt(node.from).from,
      to: state.doc.lineAt(node.to).to,
      source: state.sliceDoc(node.from, node.to),
    }))
    .filter((block) => !touches(block));
};

const build = (state: EditorState): DecorationSet => {
  const sizes = tableSizes(state.field(fontSize));
  const names = state.field(definitions);

  return Decoration.set(
    planTableBlocks(state, state.field(focused)).map(({ from, source, to }) =>
      Decoration.replace({
        widget: tableWidget({ source, names }, sizes),
        block: true,
      }).range(from, to),
    ),
  );
};

const isUnchanged = ({ startState, state }: Transaction): boolean =>
  startState.doc === state.doc &&
  startState.selection === state.selection &&
  startState.field(focused) === state.field(focused) &&
  startState.field(fontSize) === state.field(fontSize) &&
  syntaxTree(startState) === syntaxTree(state);

const drawnTables = StateField.define<DecorationSet>({
  create: build,
  update: (value, transaction) =>
    isUnchanged(transaction) ? value : build(transaction.state),
  provide: (field) => EditorView.decorations.from(field),
});

/** WYSIWYG エディタの、選択が触れていない表を、描いた表に置き換える拡張。 */
export const wysiwygTables = (): Extension => [
  focused,
  definitions,
  measuredFontSize,
  drawnTables,
];
