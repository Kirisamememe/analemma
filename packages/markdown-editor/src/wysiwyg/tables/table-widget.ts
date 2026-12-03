import { type EditorView, WidgetType } from "@codemirror/view";

import { sameContext } from "../blocks/block-dom";
import { buildTable, patchTable } from "./table-dom";
import type { TableMaterial } from "./table-drawing";
import { tableHeight } from "./table-metrics";

class TableWidget extends WidgetType {
  readonly material: TableMaterial;

  readonly rootFontSize: number;

  constructor(material: TableMaterial, rootFontSize: number) {
    super();
    this.material = material;
    this.rootFontSize = rootFontSize;
  }

  override eq(other: TableWidget): boolean {
    return (
      other.material.source === this.material.source &&
      this.matchesContext(other) &&
      other.rootFontSize === this.rootFontSize
    );
  }

  override get estimatedHeight(): number {
    return tableHeight(
      this.material.source.split("\n").length,
      this.rootFontSize,
    );
  }

  override toDOM(view: EditorView): HTMLElement {
    return buildTable(view, this.material);
  }

  override updateDOM(
    dom: HTMLElement,
    ...[, previous]: [EditorView, this]
  ): boolean {
    return this.matchesContext(previous) && patchTable(dom, this.material);
  }

  private matchesContext(previous: TableWidget): boolean {
    return (
      sameContext(this.material.context, previous.material.context) &&
      (this.material.names === previous.material.names ||
        !this.material.source.includes("["))
    );
  }
}

/** 表の記法を描く、CodeMirror の `WidgetType` を作る。 */
export const tableWidget = (
  material: TableMaterial,
  rootFontSize: number,
): WidgetType => new TableWidget(material, rootFontSize);
