import type { DirectiveDefinition } from "./directives/directive-definition";
import {
  type FootnoteLabels,
  type RenderedMarkdown,
  renderDocument,
} from "./html/render-document";
import type { MarkdownDocument } from "./markdown-document";
import { readSyntax } from "./parse/read-syntax";
import { revertInvalidDirectives } from "./parse/revert-invalid-directives";

/** `createMarkdown` に渡す設定。 */
export type MarkdownOptions = {
  /** 本文で使える、leaf の directive の定義。 */
  readonly directives?: readonly DirectiveDefinition[];
  /** 脚注に付ける文言。 */
  readonly footnotes?: FootnoteLabels;
};

/** 設定を持った、本文の解析器。 */
export type Markdown = {
  /** 本文の文字列を解析する。 */
  readonly parse: (source: string) => MarkdownDocument;
  /** 解析した本文を、HTML の構文木にする。 */
  readonly render: (document: MarkdownDocument) => RenderedMarkdown;
};

/** 本文の解析器を作る。 */
export const createMarkdown = ({
  directives = [],
  footnotes = {},
}: MarkdownOptions = {}): Markdown => {
  const definitions = new Map(
    directives.map((definition) => [definition.name, definition]),
  );

  return {
    parse: (source) => ({
      source,
      ...revertInvalidDirectives({
        definitions,
        source,
        tree: readSyntax(source),
      }),
    }),
    render: (document) => renderDocument({ definitions, document, footnotes }),
  };
};
