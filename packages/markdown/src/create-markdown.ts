import type { Root } from "mdast";

import type { DirectiveDefinition } from "./directives/directive-definition";
import type { MarkdownIssue } from "./markdown-issue";
import { readSyntax } from "./parse/read-syntax";
import { resolveDirectives } from "./parse/resolve-directives";

/** `createMarkdown` に渡す設定。 */
export type MarkdownOptions = {
  /** 本文で使える、leaf の directive の定義。 */
  readonly directives?: readonly DirectiveDefinition[];
};

/** 解析した本文。 */
export type MarkdownDocument = {
  /** 本文の文字列。 */
  readonly source: string;
  /** 本文の構文木(mdast)。 */
  readonly tree: Root;
  /** 解析で見つけた誤り。 */
  readonly issues: readonly MarkdownIssue[];
};

/** 設定を持った、本文の解析器。 */
export type Markdown = {
  /** 本文の文字列を解析する。 */
  readonly parse: (source: string) => MarkdownDocument;
};

/** 本文の解析器を作る。 */
export const createMarkdown = ({
  directives = [],
}: MarkdownOptions = {}): Markdown => {
  const definitions = new Map(
    directives.map((definition) => [definition.name, definition]),
  );

  return {
    parse: (source) => ({
      source,
      ...resolveDirectives({ definitions, source, tree: readSyntax(source) }),
    }),
  };
};
