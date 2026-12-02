import type { EditorView } from "@codemirror/view";

import { definitions } from "../looks/definitions";
import {
  type BodyPatch,
  bodyPatch,
  type Drawing,
  drawingOf,
  type RowDrawing,
  splitTable,
  type TableMaterial,
} from "./table-drawing";
import { TABLE_LINES } from "./table-looks";
import { type CellPick, cellPosition } from "./table-position";
import { cellRuns, type Run } from "./table-runs";

const ROW_SOURCE = "data-source";
const BODY_OFFSET = 2;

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
  { drawing, line, row }: RowDrawing,
): void => {
  const tag = element.parentElement?.tagName === "THEAD" ? "th" : "td";

  element.setAttribute(ROW_SOURCE, line);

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

const drawAll = (wrapper: HTMLElement, drawing: Drawing): void => {
  const table = document.createElement("table");
  const head = table.createTHead();
  const body = table.createTBody();
  const lines = drawing.source.split("\n");

  table.className = "mde-table";
  table.setAttribute(ROW_SOURCE, splitTable(drawing.source).head);
  wrapper.style.setProperty(TABLE_LINES, String(drawing.shape.lines));

  fillRow(head.insertRow(), {
    drawing,
    row: drawing.shape.header,
    line: lines[0] ?? "",
  });

  for (const [index, row] of drawing.shape.rows.entries()) {
    fillRow(body.insertRow(), {
      drawing,
      row,
      line: lines[index + BODY_OFFSET] ?? "",
    });
  }

  wrapper.replaceChildren(table);
};

const patchBody = (
  body: HTMLTableSectionElement,
  { removed, rows, start }: BodyPatch,
): void => {
  const kept = body.rows.length - removed + rows.length;

  for (const [offset, row] of rows.entries()) {
    fillRow(
      (offset < removed ? body.rows[start + offset] : undefined) ??
        body.insertRow(start + offset),
      row,
    );
  }

  while (body.rows.length > kept) {
    body.deleteRow(start + rows.length);
  }
};

const pickOf = (target: EventTarget | null): CellPick | undefined => {
  const cell = target instanceof Element ? target.closest("td, th") : null;
  const row = cell?.parentElement;

  return cell instanceof HTMLTableCellElement &&
    row instanceof HTMLTableRowElement
    ? {
        line: cell.tagName === "TH" ? 0 : row.sectionRowIndex + BODY_OFFSET,
        column: cell.cellIndex,
      }
    : undefined;
};

/** 表の記法から、表を描いた要素を作る。 */
export const buildTable = (view: EditorView, source: string): HTMLElement => {
  const wrapper = document.createElement("div");

  const drawing = drawingOf({
    source,
    names: view.state.field(definitions),
  });

  wrapper.className = "mde-table-wrap";

  if (drawing !== undefined) {
    drawAll(wrapper, drawing);
  }

  wrapper.addEventListener("mousedown", (event) => {
    const cell = pickOf(event.target);

    event.preventDefault();
    view.focus();

    view.dispatch({
      selection: {
        anchor: cellPosition(view.state, {
          from: view.posAtDOM(wrapper),
          ...(cell === undefined ? {} : { cell }),
        }),
      },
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
  const table = wrapper.querySelector("table");
  const body = table?.tBodies[0];
  const { body: next, head } = splitTable(source);

  if (
    table === null ||
    body === undefined ||
    table.getAttribute(ROW_SOURCE) !== head
  ) {
    return false;
  }

  const patch = bodyPatch({
    head,
    names,
    next,
    previous: [...body.rows].map((row) => row.getAttribute(ROW_SOURCE) ?? ""),
  });

  if (patch === undefined) {
    return false;
  }

  wrapper.style.setProperty(TABLE_LINES, String(next.length + BODY_OFFSET));
  patchBody(body, patch);

  return true;
};
