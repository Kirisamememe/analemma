import type { Root } from "hast";

import {
  createMarkdownParser,
  type MarkdownDocument,
  type MarkdownIssue,
  type MarkdownParser,
} from "@analemma/markdown-parser";

import type { DirectiveDefinition } from "./directives/directive-definition";
import type { FootnoteLabels } from "./document-hast";
import { findIssues } from "./issues/find-issues";
import { renderDocument } from "./render-document";

/** `createMarkdown` に渡す設定。 */
export type MarkdownOptions = {
  /** 本文で使える、leaf の directive の定義。 */
  readonly directives?: readonly DirectiveDefinition[];
  /** 脚注に付ける文言。 */
  readonly footnotes?: FootnoteLabels;
};

/** 設定を持った、本文の解析器と、HTML への変換と、誤りを探す処理。 */
export type Markdown = MarkdownParser & {
  /** 解析した本文を、HTML の構文木にする。 */
  readonly render: (document: MarkdownDocument) => Root;
  /** 解析した本文から、解析の誤りと、HTML にするときの誤りを探す。 */
  readonly findIssues: (document: MarkdownDocument) => readonly MarkdownIssue[];
};

/** 本文の解析器と、HTML への変換と、誤りを探す処理を作る。 */
export const createMarkdown = ({
  directives = [],
  footnotes = {},
}: MarkdownOptions = {}): Markdown => {
  const parser = createMarkdownParser({ directives });

  const definitions = new Map(
    directives.map((directive) => [directive.name, directive]),
  );

  return {
    ...parser,
    render: (document) =>
      renderDocument({
        definitions,
        document: parser.recheck(document),
        footnotes,
      }),
    findIssues: (document) =>
      findIssues({ definitions, document: parser.recheck(document) }),
  };
};
