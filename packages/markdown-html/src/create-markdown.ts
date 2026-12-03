import {
  createMarkdownParser,
  type MarkdownDocument,
  type MarkdownParser,
} from "@analemma/markdown-parser";

import type { DirectiveDefinition } from "./directives/directive-definition";
import {
  type FootnoteLabels,
  type RenderedMarkdown,
  renderDocument,
} from "./render-document";

/** `createMarkdown` に渡す設定。 */
export type MarkdownOptions = {
  /** 本文で使える、leaf の directive の定義。 */
  readonly directives?: readonly DirectiveDefinition[];
  /** 脚注に付ける文言。 */
  readonly footnotes?: FootnoteLabels;
};

/** 設定を持った、本文の解析器と、HTML への変換。 */
export type Markdown = MarkdownParser & {
  /** 解析した本文を、HTML の構文木にする。 */
  readonly render: (document: MarkdownDocument) => RenderedMarkdown;
};

/** 本文の解析器と、HTML への変換を作る。 */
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
  };
};
