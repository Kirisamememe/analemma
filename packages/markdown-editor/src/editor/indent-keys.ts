import { indentLess, indentMore } from "@codemirror/commands";
import { indentUnit } from "@codemirror/language";
import {
  countColumn,
  EditorSelection,
  type Extension,
  type StateCommand,
} from "@codemirror/state";
import { keymap } from "@codemirror/view";

import { indentListItem, outdentListItem } from "./list-indent";

const UNIT = 4;

const insertIndent: StateCommand = ({ dispatch, state }) => {
  if (state.selection.ranges.some((range) => !range.empty)) {
    return indentMore({ state, dispatch });
  }

  dispatch(
    state.update(
      state.changeByRange((range) => {
        const line = state.doc.lineAt(range.from);

        const column = countColumn(
          line.text.slice(0, range.from - line.from),
          state.tabSize,
        );

        const insert = " ".repeat(UNIT - (column % UNIT));

        return {
          changes: { from: range.from, insert },
          range: EditorSelection.cursor(range.from + insert.length),
        };
      }),
      { userEvent: "input.indent" },
    ),
  );

  return true;
};

/** 箇条書きの項目を深くし、箇条書きの外では、字下げの空白を入れる。 */
export const indentWithTab: StateCommand = (target) =>
  indentListItem(target) || insertIndent(target);

/** 箇条書きの項目を浅くし、箇条書きの外では、行の字下げを減らす。 */
export const outdentWithTab: StateCommand = (target) =>
  outdentListItem(target) || indentLess(target);

/** Tab と Shift+Tab を、字下げの操作に割り当てる拡張。 */
export const indentKeys: Extension = [
  indentUnit.of(" ".repeat(UNIT)),
  keymap.of([
    { key: "Tab", run: indentWithTab },
    { key: "Shift-Tab", run: outdentWithTab },
  ]),
];
