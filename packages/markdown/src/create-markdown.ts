import type {
  DirectiveDefinition,
  DirectiveSyntax,
} from "./directives/directive-definition";
import type { FootnoteLabels } from "./html/convert-tree";
import { type RenderedMarkdown, renderDocument } from "./html/render-document";
import type { MarkdownDocument } from "./markdown-document";
import { readSyntax } from "./parse/read-syntax";
import { revertInvalidDirectives } from "./parse/revert-invalid-directives";

/** `createMarkdownParser` に渡す設定。 */
export type MarkdownParserOptions = {
  /** 本文で使える、leaf の directive の書き方。 */
  readonly directives?: readonly DirectiveSyntax[];
};

/** `createMarkdown` に渡す設定。 */
export type MarkdownOptions = {
  /** 本文で使える、leaf の directive の定義。 */
  readonly directives?: readonly DirectiveDefinition[];
  /** 脚注に付ける文言。 */
  readonly footnotes?: FootnoteLabels;
};

/** 設定を持った、本文の解析器。 */
export type MarkdownParser = {
  /** 本文の文字列を解析する。 */
  readonly parse: (source: string) => MarkdownDocument;
};

/** 設定を持った、本文の解析器と、HTML への変換。 */
export type Markdown = MarkdownParser & {
  /** 解析した本文を、HTML の構文木にする。 */
  readonly render: (document: MarkdownDocument) => RenderedMarkdown;
};

const byName = <Syntax extends DirectiveSyntax>(
  directives: readonly Syntax[],
): ReadonlyMap<string, Syntax> => {
  const names = directives.map(({ name }) => name);
  const repeated = names.filter((name, index) => names.indexOf(name) < index);

  if (repeated.length > 0) {
    throw new Error(
      `同じ名前の directive を、2つ以上は渡せない: ${[...new Set(repeated)].join("、")}`,
    );
  }

  return new Map(directives.map((directive) => [directive.name, directive]));
};

const parserFor = (
  definitions: ReadonlyMap<string, DirectiveSyntax>,
): MarkdownParser => ({
  parse: (source) => ({
    source,
    ...revertInvalidDirectives({
      definitions,
      source,
      tree: readSyntax(source),
    }),
  }),
});

const recheck = (
  { issues, source, tree }: MarkdownDocument,
  definitions: ReadonlyMap<string, DirectiveSyntax>,
): MarkdownDocument => {
  const reverted = revertInvalidDirectives({ definitions, source, tree });

  return {
    source,
    tree: reverted.tree,
    issues: [...issues, ...reverted.issues],
  };
};

/** 本文の解析器を作る。 */
export const createMarkdownParser = ({
  directives = [],
}: MarkdownParserOptions = {}): MarkdownParser => parserFor(byName(directives));

/** 本文の解析器と、HTML への変換を作る。 */
export const createMarkdown = ({
  directives = [],
  footnotes = {},
}: MarkdownOptions = {}): Markdown => {
  const definitions = byName(directives);

  return {
    ...parserFor(definitions),
    render: (document) =>
      renderDocument({
        definitions,
        document: recheck(document, definitions),
        footnotes,
      }),
  };
};
