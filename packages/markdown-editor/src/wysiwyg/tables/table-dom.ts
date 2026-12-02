import { syntaxTree } from "@codemirror/language";
import { EditorState } from "@codemirror/state";
import type { EditorView } from "@codemirror/view";
import type { SyntaxNode } from "@lezer/common";

import { markdownLanguage } from "../../editor/markdown-language";
import { type Definitions, definitions } from "../looks/definitions";
import { planInlineLooks } from "../looks/plan-looks";
import { TABLE_LINES } from "./table-looks";
import { cellRuns, indexLooks, type LookIndex, type Run } from "./table-runs";
import { readTable, type TableRow, type TableShape } from "./table-shape";

/** 表を描く材料。 */
type Drawing = {
  /** 表の記法。 */
  readonly source: string;
  /** 表の形。 */
  readonly shape: TableShape;
  /** 表の記法に重ねる見た目。 */
  readonly looks: LookIndex;
};

/** 表を描く元になるもの。 */
export type TableMaterial = {
  /** 表の記法。 */
  readonly source: string;
  /** 本文に書いてある、定義の名前。 */
  readonly names: Definitions;
};

/** 描く行と、その置き場所。 */
type RowDrawing = {
  /** 表を描く材料。 */
  readonly drawing: Drawing;
  /** 描く行。 */
  readonly row: TableRow;
  /** セルの要素の名前。 */
  readonly tag: "td" | "th";
};

const ROW_SOURCE = "data-source";

const drawingOf = (source: string, names: Definitions): Drawing | undefined => {
  const shape = readTable(source);

  return shape === undefined
    ? undefined
    : {
        source,
        shape,
        looks: indexLooks(
          planInlineLooks(
            EditorState.create({
              doc: source,
              extensions: [markdownLanguage.extension],
            }),
            names,
          ),
        ),
      };
};

const runNode = ({ names, text }: Run): Node => {
  if (names.length === 0) {
    return document.createTextNode(text);
  }

  const span = document.createElement("span");

  span.className = names.join(" ");
  span.textContent = text;

  return span;
};

const fillRow = (
  element: HTMLTableRowElement,
  { drawing, row, tag }: RowDrawing,
): void => {
  element.setAttribute(ROW_SOURCE, drawing.source.slice(row.from, row.to));

  element.replaceChildren(
    ...row.cells.map((cell, index) => {
      const cellElement = document.createElement(tag);
      const align = drawing.shape.aligns[index] ?? "none";

      cellElement.style.textAlign = align === "none" ? "" : align;

      cellElement.replaceChildren(
        ...cellRuns({
          source: drawing.source,
          cell,
          looks: drawing.looks,
        }).map((run) => runNode(run)),
      );

      return cellElement;
    }),
  );
};

const syncRow = (element: HTMLTableRowElement, row: RowDrawing): void => {
  const source = row.drawing.source.slice(row.row.from, row.row.to);

  if (element.getAttribute(ROW_SOURCE) !== source) {
    fillRow(element, row);
  }
};

const syncBody = (body: HTMLTableSectionElement, drawing: Drawing): void => {
  for (const [index, row] of drawing.shape.rows.entries()) {
    syncRow(body.rows[index] ?? body.insertRow(), { drawing, row, tag: "td" });
  }

  while (body.rows.length > drawing.shape.rows.length) {
    body.deleteRow(-1);
  }
};

const syncTable = (wrapper: HTMLElement, drawing: Drawing): void => {
  const table =
    wrapper.querySelector("table") ?? document.createElement("table");

  const head = table.tHead ?? table.createTHead();
  const body = table.tBodies[0] ?? table.createTBody();
  const columns = drawing.shape.aligns.join(",");

  if (table.dataset["columns"] !== columns) {
    head.replaceChildren();
    body.replaceChildren();
    table.dataset["columns"] = columns;
  }

  table.className = "mde-table";
  wrapper.style.setProperty(TABLE_LINES, String(drawing.shape.lines));

  syncRow(head.rows[0] ?? head.insertRow(), {
    drawing,
    row: drawing.shape.header,
    tag: "th",
  });
  syncBody(body, drawing);

  if (table.parentElement !== wrapper) {
    wrapper.replaceChildren(table);
  }
};

const tableAround = (node: SyntaxNode | null): SyntaxNode | null =>
  node === null || node.name === "Table" ? node : tableAround(node.parent);

const positionOf = (view: EditorView, target: EventTarget | null): number => {
  const wrapper =
    target instanceof Element ? target.closest(".mde-table-wrap") : null;

  const cell = target instanceof Element ? target.closest("td, th") : null;
  const from = wrapper === null ? 0 : view.posAtDOM(wrapper);
  const table = tableAround(syntaxTree(view.state).resolveInner(from, 1));

  if (
    table === null ||
    !(cell instanceof HTMLTableCellElement) ||
    !(cell.parentElement instanceof HTMLTableRowElement)
  ) {
    return from;
  }

  const shape = readTable(view.state.sliceDoc(table.from, table.to));

  const row =
    cell.tagName === "TH"
      ? shape?.header
      : shape?.rows[cell.parentElement.sectionRowIndex];

  return table.from + (row?.cells[cell.cellIndex]?.from ?? 0);
};

/** 表の記法から、表を描いた要素を作る。 */
export const buildTable = (view: EditorView, source: string): HTMLElement => {
  const wrapper = document.createElement("div");
  const drawing = drawingOf(source, view.state.field(definitions));

  wrapper.className = "mde-table-wrap";

  if (drawing !== undefined) {
    syncTable(wrapper, drawing);
  }

  wrapper.addEventListener("mousedown", (event) => {
    event.preventDefault();
    view.focus();

    view.dispatch({
      selection: { anchor: positionOf(view, event.target) },
      userEvent: "select.pointer",
    });
  });

  return wrapper;
};

/** 表を描いた要素を、変わった行だけ作り直して、表の記法に合わせる。 */
export const patchTable = (
  wrapper: HTMLElement,
  { names, source }: TableMaterial,
): boolean => {
  const drawing = drawingOf(source, names);

  if (drawing === undefined) {
    return false;
  }

  syncTable(wrapper, drawing);

  return true;
};
