import { Parser, type PartialParse, Tree } from "@lezer/common";
import type { MarkdownExtension, MarkdownParser } from "@lezer/markdown";

import { resolveReferences } from "../inline/document-references";
import { literalBrackets } from "../inline/literal-brackets";

const withPrefix = (parse: PartialParse, length: number): PartialParse => ({
  get parsedPos() {
    return Math.max(length, parse.parsedPos);
  },
  get stoppedAt() {
    return parse.stoppedAt;
  },
  stopAt: (pos) => {
    parse.stopAt(pos);
  },
  advance: () => {
    const tree = parse.advance();

    return tree === null
      ? null
      : new Tree(
          tree.type,
          tree.children,
          tree.positions.map((pos) => pos + length),
          tree.length + length,
          tree.propValues,
        );
  },
});

/** 原稿の先頭の BOM を解析範囲から除き、構文木を原稿内の位置で返す。 */
export class ManuscriptParser extends Parser {
  readonly #grammar: MarkdownParser;

  constructor(grammar: MarkdownParser) {
    super();
    this.#grammar = grammar.configure(literalBrackets());
  }

  get nodeSet(): MarkdownParser["nodeSet"] {
    return this.#grammar.nodeSet;
  }

  configure(extension: MarkdownExtension): ManuscriptParser {
    return new ManuscriptParser(this.#grammar.configure(extension));
  }

  /** 文書の定義名を使い、その一部を断片内の位置で読む。 */
  parseFragment(source: string, links: ReadonlySet<string>): Tree {
    return this.#grammar.configure(literalBrackets(links)).parse(source);
  }

  parseInline(
    ...args: Parameters<MarkdownParser["parseInline"]>
  ): ReturnType<MarkdownParser["parseInline"]> {
    return this.#grammar.parseInline(...args);
  }

  createParse(
    ...[input, fragments, ranges]: Parameters<Parser["createParse"]>
  ): PartialParse {
    const first = ranges[0];

    return resolveReferences(this.#grammar, {
      input,
      from: first?.from ?? 0,
      fragments,
      start: (grammar, reusable) => {
        if (
          first?.from !== 0 ||
          first.to === 0 ||
          input.read(0, 1) !== "\uFEFF"
        ) {
          return grammar.createParse(input, reusable, ranges);
        }

        const rest = ranges.slice(1);

        const content =
          first.to === 1 ? rest : [{ from: 1, to: first.to }, ...rest];

        return withPrefix(
          grammar.startParse(input, reusable, content),
          content[0]?.from ?? 1,
        );
      },
    });
  }
}
