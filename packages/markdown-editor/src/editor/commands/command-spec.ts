import { isolateHistory } from "@codemirror/commands";
import {
  type ChangeSet,
  EditorSelection,
  type EditorState,
  type TransactionSpec,
} from "@codemirror/state";

import { LITERAL_BLOCKS } from "../markdown-language";

/** 行ごとには変えず、ブロックの全体で扱う、ブロックの名前。 */
export const WHOLE_BLOCKS: ReadonlySet<string> = new Set([
  ...LITERAL_BLOCKS,
  "Table",
]);

/** コマンドによる変更を、前後の入力とは別の、1回の取り消しで戻る単位にする。 */
export const commandSpec = (
  edit: Pick<TransactionSpec, "changes" | "selection">,
): TransactionSpec => ({
  ...edit,
  annotations: isolateHistory.of("full"),
  scrollIntoView: true,
  userEvent: "input",
});

/** 選択の両端を、変更後の本文で同じ文字の直前にあたる位置へ移す。 */
export const mappedSelection = (
  state: EditorState,
  changes: ChangeSet,
): EditorSelection => {
  const { anchor, head } = state.selection.main;

  return EditorSelection.single(
    changes.mapPos(anchor, 1),
    changes.mapPos(head, 1),
  );
};
