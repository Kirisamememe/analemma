import { isolateHistory } from "@codemirror/commands";
import {
  type ChangeSet,
  EditorSelection,
  type EditorState,
  type TransactionSpec,
} from "@codemirror/state";

/** 中身を Markdown として読まない、ブロックの名前。 */
export const LITERAL_BLOCKS: ReadonlySet<string> = new Set([
  "FencedCode",
  "CodeBlock",
  "HTMLBlock",
  "CommentBlock",
]);

/** 行ごとには変えず、ブロックの全体で扱う、ブロックの名前。 */
export const WHOLE_BLOCKS: ReadonlySet<string> = new Set([
  ...LITERAL_BLOCKS,
  "Table",
]);

/** 命令の変更を、前後の入力とは別の、1件の取り消しにする。 */
export const commandSpec = (
  edit: Pick<TransactionSpec, "changes" | "selection">,
): TransactionSpec => ({
  ...edit,
  annotations: isolateHistory.of("full"),
  scrollIntoView: true,
  userEvent: "input",
});

/** 選択を、変更の後ろの、同じ文字の前へ写す。 */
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
