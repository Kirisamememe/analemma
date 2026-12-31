import type { DirectiveSyntax } from "./directives/directive-definition";
import type { MarkdownDocument } from "./markdown-document";
import { readSyntax } from "./parse/read-syntax";
import { revertInvalidDirectives } from "./parse/revert-invalid-directives";

/** `createMarkdownParser` に渡す設定。 */
export type MarkdownParserOptions = {
  /** 本文で使える、leaf の directive の構文の定義。 */
  readonly directives?: readonly DirectiveSyntax[];
};

/** 設定を持った、本文の解析器。 */
export type MarkdownParser = {
  /** 本文の文字列を解析する。 */
  readonly parse: (source: string) => MarkdownDocument;
  /** 解析した本文を、この解析器の directive の構文の定義で、もう一度確かめる。 */
  readonly recheck: (document: MarkdownDocument) => MarkdownDocument;
};

const byName = (
  directives: readonly DirectiveSyntax[],
): ReadonlyMap<string, DirectiveSyntax> => {
  const names = directives.map(({ name }) => name);
  const repeated = names.filter((name, index) => names.indexOf(name) < index);

  if (repeated.length > 0) {
    throw new Error(
      `同じ名前の directive を、2つ以上は渡せない: ${[...new Set(repeated)].join("、")}`,
    );
  }

  return new Map(directives.map((directive) => [directive.name, directive]));
};

/** 本文の解析器を作る。 */
export const createMarkdownParser = ({
  directives = [],
}: MarkdownParserOptions = {}): MarkdownParser => {
  const definitions = byName(directives);

  return {
    parse: (source) => ({
      source,
      ...revertInvalidDirectives({
        definitions,
        source,
        tree: readSyntax(source),
      }),
    }),
    recheck: ({ issues, source, tree }) => {
      const reverted = revertInvalidDirectives({ definitions, source, tree });

      return {
        source,
        tree: reverted.tree,
        issues: [...issues, ...reverted.issues].toSorted(
          (first, second) => first.start - second.start,
        ),
      };
    },
  };
};
