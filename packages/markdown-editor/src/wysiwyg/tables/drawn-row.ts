import type { EditorView } from "@codemirror/view";

import { TABLE_WRAP } from "./table-dom";
import { drawnRowIndex } from "./table-position";

/** 描いた表の、本文の位置に当たる行の要素を返す。 */
export const drawnRow = (
  view: EditorView,
  position: number,
): HTMLTableRowElement | undefined => {
  const block = view.lineBlockAt(position);

  if (block.widget === null) {
    return undefined;
  }

  const { doc } = view.state;
  const line = doc.lineAt(position).number - doc.lineAt(block.from).number;

  const wrapper = [
    ...view.contentDOM.querySelectorAll<HTMLElement>(`.${TABLE_WRAP}`),
  ].find((element) => view.posAtDOM(element) === block.from);

  return wrapper?.querySelectorAll("tr")[drawnRowIndex(line)];
};

/** 描いた表の中の要素から、その行の、本文の中の位置を返す。 */
export const drawnRowPosition = (
  view: EditorView,
  target: EventTarget | null,
): number | undefined => {
  const row = target instanceof Element ? target.closest("tr") : null;
  const wrapper = row?.closest(`.${TABLE_WRAP}`);

  if (!row || !wrapper) {
    return undefined;
  }

  const { doc } = view.state;
  const first = doc.lineAt(view.posAtDOM(wrapper)).number;

  return doc.line(first + (row.rowIndex === 0 ? 0 : row.rowIndex + 1)).from;
};
