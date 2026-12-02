import {
  defineLanguageFacet,
  ensureSyntaxTree,
  Language,
  languageDataProp,
  syntaxTree,
} from "@codemirror/language";
import type { EditorState } from "@codemirror/state";
import type { Tree } from "@lezer/common";

import { editorSyntax } from "../syntax/editor-syntax";

const PARSE_BUDGET = 50;

const data = defineLanguageFacet({
  commentTokens: { block: { open: "<!--", close: "-->" } },
});

/** 編集中の本文を読む、エディタの言語。 */
export const markdownLanguage = new Language(
  data,
  editorSyntax.configure({ props: [languageDataProp.add({ Document: data })] }),
  [],
  "markdown",
);

/** 構文木を、本文の終わりまで読ませて返す。 */
export const wholeSyntaxTree = (state: EditorState): Tree =>
  ensureSyntaxTree(state, state.doc.length, PARSE_BUDGET) ?? syntaxTree(state);
