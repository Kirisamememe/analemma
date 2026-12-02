import { EditorState } from "@codemirror/state";
import type { EditorView } from "@codemirror/view";

import { markdownLanguage } from "../../editor/markdown-language";
import { type Definitions, definitions } from "../looks/definitions";
import { planInlineLooks } from "../looks/plan-looks";
import { TABLE_LINES } from "./table-looks";
import { type CellPick, cellPosition } from "./table-position";
import { cellRuns, indexLooks, type LookIndex, type Run } from "./table-runs";
import { readTable, type TableRow, type TableShape } from "./table-shape";

/** 表を描く元になるもの。 */
export type TableMaterial = {
  /** 表の記法。 */
  readonly source: string;
  /** 本文に書いてある、定義の名前。 */
  readonly names: Definitions;
};

/** 表を描く材料。 */
type Drawing = {
  /** 表の記法。 */
  readonly source: string;
  /** 表の形。 */
  readonly shape: TableShape;
  /** 表の記法に重ねる見た目。 */
  readonly looks: LookIndex;
};

/** 描く行。 */
type RowDrawing = {
  /** 表を描く材料。 */
  readonly drawing: Drawing;
  /** 描く行。 */
  readonly row: TableRow;
  /** 行の記法。 */
  readonly line: string;
};

/** 中身の行を、1行ずつ描くのに使うもの。 */
type BodyMaterial = {
  /** 見出しの行と、区切りの行の記法。 */
  readonly head: string;
  /** 中身の行の記法。 */
  readonly lines: readonly string[];
  /** 本文に書いてある、定義の名前。 */
  readonly names: Definitions;
};

const ROW_SOURCE = "data-source";
const HEAD_LINES = 2;
const BODY_OFFSET = 2;

const drawingOf = ({ names, source }: TableMaterial): Drawing | undefined => {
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

const headOf = (source: string): string =>
  source.split("\n").slice(0, HEAD_LINES).join("\n");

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

const trimRows = (body: HTMLTableSectionElement, count: number): void => {
  while (body.rows.length > count) {
    body.deleteRow(-1);
  }
};

const drawAll = (wrapper: HTMLElement, drawing: Drawing): void => {
  const table = document.createElement("table");
  const head = table.createTHead();
  const body = table.createTBody();
  const lines = drawing.source.split("\n");

  table.className = "mde-table";
  table.setAttribute(ROW_SOURCE, headOf(drawing.source));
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
  { head, lines, names }: BodyMaterial,
): boolean => {
  const changed = lines.flatMap((line, index) =>
    body.rows[index]?.getAttribute(ROW_SOURCE) === line
      ? []
      : [{ line, index }],
  );

  const drawn = changed.map(({ index, line }) => {
    const drawing = drawingOf({ source: `${head}\n${line}`, names });
    const row = drawing?.shape.rows[0];

    return drawing === undefined || row === undefined
      ? undefined
      : { index, line, drawing, row };
  });

  for (const item of drawn) {
    if (item !== undefined) {
      fillRow(body.rows[item.index] ?? body.insertRow(), item);
    }
  }

  trimRows(body, lines.length);

  return drawn.every((item) => item !== undefined);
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
  const lines = source.split("\n");
  const head = headOf(source);

  if (
    table === null ||
    body === undefined ||
    table.getAttribute(ROW_SOURCE) !== head
  ) {
    return false;
  }

  wrapper.style.setProperty(TABLE_LINES, String(lines.length));

  return patchBody(body, { head, lines: lines.slice(HEAD_LINES), names });
};
