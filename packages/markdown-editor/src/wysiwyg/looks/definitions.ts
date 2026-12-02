import { syntaxTree } from "@codemirror/language";
import { type EditorState, StateField } from "@codemirror/state";

import {
  collectReferences,
  type Definitions,
} from "@analemma/markdown-parser/syntax";

import { wholeSyntaxTree } from "../../editor/markdown-language";

/** 本文の構文木からリンクと脚注の定義を集める。 */
export const collectDefinitions = (state: EditorState): Definitions =>
  collectReferences(wholeSyntaxTree(state), {
    text: (from, to) => state.sliceDoc(from, to),
    lineStart: (pos) => state.doc.lineAt(pos).from,
  });

const sameNames = (
  left: ReadonlySet<string>,
  right: ReadonlySet<string>,
): boolean => left.size === right.size && left.isSubsetOf(right);

/** 本文に書いてある定義の名前を持つ、エディタの状態の field。 */
export const definitions = StateField.define<Definitions>({
  create: collectDefinitions,
  update: (value, transaction) => {
    if (syntaxTree(transaction.state) === syntaxTree(transaction.startState)) {
      return value;
    }

    const next = collectDefinitions(transaction.state);

    return sameNames(next.links, value.links) &&
      sameNames(next.footnotes, value.footnotes)
      ? value
      : next;
  },
});
