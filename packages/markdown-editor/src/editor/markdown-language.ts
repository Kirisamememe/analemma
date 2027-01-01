import {
  defineLanguageFacet,
  ensureSyntaxTree,
  Language,
  languageDataProp,
  syntaxTree,
} from "@codemirror/language";
import type { EditorState } from "@codemirror/state";
import type { Tree } from "@lezer/common";

import { markdownSyntax } from "@analemma/markdown-parser/syntax";

const PARSE_BUDGET = 50;

/** 中身を Markdown として読まない、ブロックの名前。 */
export const LITERAL_BLOCKS: ReadonlySet<string> = new Set([
  "FencedCode",
  "HTMLBlock",
  "CommentBlock",
  "ProcessingInstructionBlock",
]);

const data = defineLanguageFacet({
  commentTokens: { block: { open: "<!--", close: "-->" } },
});

/** 編集中の本文を読む、エディタの言語。 */
export const markdownLanguage = new Language(
  data,
  markdownSyntax.configure({
    props: [languageDataProp.add({ Document: data })],
  }),
  [],
  "markdown",
);

/** 本文の末尾まで解析を進めて、構文木を返す。 */
export const wholeSyntaxTree = (state: EditorState): Tree =>
  ensureSyntaxTree(state, state.doc.length, PARSE_BUDGET) ?? syntaxTree(state);
