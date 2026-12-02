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
