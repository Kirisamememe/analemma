import { type EditorView, WidgetType } from "@codemirror/view";

import { definitions } from "../looks/definitions";
import { buildTable, patchTable } from "./table-dom";
import { tableHeights, type TableSizes } from "./table-metrics";

class TableWidget extends WidgetType {
  readonly source: string;

  readonly sizes: TableSizes;

  constructor(source: string, sizes: TableSizes) {
    super();
    this.source = source;
    this.sizes = sizes;
  }

  override eq(other: TableWidget): boolean {
    return (
      other.source === this.source &&
      other.sizes.row === this.sizes.row &&
      other.sizes.line === this.sizes.line
    );
  }

  override get estimatedHeight(): number {
    return tableHeights(this.source.split("\n").length, this.sizes).total;
  }

  override toDOM(view: EditorView): HTMLElement {
    return buildTable(view, this.source);
  }

  override updateDOM(dom: HTMLElement, view: EditorView): boolean {
    return patchTable(dom, {
      source: this.source,
      names: view.state.field(definitions),
    });
  }
}

/** 表の記法を描く、CodeMirror の `WidgetType` を作る。 */
export const tableWidget = (source: string, sizes: TableSizes): WidgetType =>
  new TableWidget(source, sizes);
