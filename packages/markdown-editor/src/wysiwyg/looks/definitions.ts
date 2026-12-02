import { syntaxTree } from "@codemirror/language";
import { type EditorState, StateField } from "@codemirror/state";

import {
  collectReferences,
  type Definitions,
} from "@analemma/markdown-parser/syntax";

import { wholeSyntaxTree } from "../../editor/markdown-language";

/** 本文の構文木からリンクと脚注の定義を集める。 */
export const collectDefinitions = (state: EditorState): Definitions =>
  collectReferences(wholeSyntaxTree(state), (from, to) =>
    state.sliceDoc(from, to),
  );

/** 本文に書いてある定義の名前を持つ、エディタの状態の field。 */
export const definitions = StateField.define<Definitions>({
  create: collectDefinitions,
  update: (value, transaction) =>
    syntaxTree(transaction.state) === syntaxTree(transaction.startState)
      ? value
      : collectDefinitions(transaction.state),
});
