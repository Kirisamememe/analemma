import type { Transaction } from "@codemirror/state";

import { isRelayed } from "../editor/text-relay";
import { isSameSpan, selectedLines } from "./linked-lines";

const isHistory = (transaction: Transaction): boolean =>
  transaction.isUserEvent("undo") || transaction.isUserEvent("redo");

const keepsSelection = ({
  changes,
  newSelection,
  startState,
}: Transaction): boolean => newSelection.eq(startState.selection.map(changes));

const keepsLines = ({ changes, startState, state }: Transaction): boolean => {
  const { from, to } = selectedLines(startState);

  return isSameSpan(selectedLines(state), {
    from: changes.mapPos(from, -1),
    to: changes.mapPos(to, 1),
  });
};

/** 管理者が、このエディタのカーソルの所で行った操作かを返す。 */
export const isOperation = (transaction: Transaction): boolean =>
  !isRelayed(transaction) &&
  (transaction.docChanged || transaction.selection !== undefined) &&
  !(
    isHistory(transaction) &&
    keepsSelection(transaction) &&
    keepsLines(transaction)
  );
