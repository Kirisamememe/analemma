import {
  defineLanguageFacet,
  Language,
  languageDataProp,
} from "@codemirror/language";

import { editorSyntax } from "../syntax/editor-syntax";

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
