import { type EditorView, WidgetType } from "@codemirror/view";

import { buildTable, patchTable } from "./table-dom";
import type { TableMaterial } from "./table-drawing";
import { tableHeights, type TableSizes } from "./table-metrics";

class TableWidget extends WidgetType {
  readonly material: TableMaterial;

  readonly sizes: TableSizes;

  constructor(material: TableMaterial, sizes: TableSizes) {
    super();
    this.material = material;
    this.sizes = sizes;
  }

  override eq(other: TableWidget): boolean {
    return (
      other.material.source === this.material.source &&
      this.matchesDefinitions(other) &&
      other.sizes.row === this.sizes.row &&
      other.sizes.line === this.sizes.line
    );
  }

  override get estimatedHeight(): number {
    return tableHeights(this.material.source.split("\n").length, this.sizes)
      .total;
  }

  override toDOM(view: EditorView): HTMLElement {
    return buildTable(view, this.material);
  }

  override updateDOM(
    dom: HTMLElement,
    ...[, previous]: [EditorView, this]
  ): boolean {
    return this.matchesDefinitions(previous) && patchTable(dom, this.material);
  }

  private matchesDefinitions(previous: TableWidget): boolean {
    return (
      this.material.names === previous.material.names ||
      !this.material.source.includes("[")
    );
  }
}

/** 表の記法を描く、CodeMirror の `WidgetType` を作る。 */
export const tableWidget = (
  material: TableMaterial,
  sizes: TableSizes,
): WidgetType => new TableWidget(material, sizes);
