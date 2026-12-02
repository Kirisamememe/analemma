import type { Input, PartialParse, Tree, TreeFragment } from "@lezer/common";
import type { MarkdownParser } from "@lezer/markdown";

import { collectReferences } from "../../parse/inline/references";
import { literalBrackets } from "./literal-brackets";

/** 文書の範囲と、ブロックの解析を始める手段。 */
type Parse = {
  /** Lezer が読み進める原稿。 */
  readonly input: Input;
  /** 構文木の先頭に対応する原稿内の位置。 */
  readonly from: number;
  /** 変更されず、再利用できる構文木の範囲。 */
  readonly fragments: readonly TreeFragment[];
  /** 選んだ文法と構文木で解析を始める関数。 */
  readonly start: (
    grammar: MarkdownParser,
    fragments: readonly TreeFragment[],
  ) => PartialParse;
};

const labels = new WeakMap<Tree, ReadonlySet<string>>();
const EMPTY: ReadonlySet<string> = new Set();
const CHUNK = 256;

const sourceOf = ({ input, from }: Parse) => ({
  text: (start: number, end: number) => input.read(from + start, from + end),
  lineStart: (pos: number) => {
    let end = pos;

    while (end > 0) {
      const start = Math.max(0, end - CHUNK);
      const newline = input.read(from + start, from + end).lastIndexOf("\n");

      if (newline >= 0) return start + newline + 1;

      end = start;
    }

    return 0;
  },
});

const sameNames = (a: ReadonlySet<string>, b: ReadonlySet<string>): boolean =>
  a === b || (a.size === b.size && [...a].every((name) => b.has(name)));

/** 定義の集合が変わったときに、参照先に応じてリンクの範囲を読み直す。 */
export const resolveReferences = (
  grammar: MarkdownParser,
  options: Parse,
): PartialParse => {
  const { fragments, start } = options;
  const previous = fragments[0];
  let links =
    previous === undefined ? EMPTY : (labels.get(previous.tree) ?? EMPTY);

  const shared = fragments.filter(
    ({ tree }) =>
      labels.has(tree) && sameNames(labels.get(tree) ?? EMPTY, links),
  );

  let parse = start(grammar.configure(literalBrackets(links)), shared);
  let resolved = false;

  return {
    get parsedPos() {
      return parse.parsedPos;
    },
    get stoppedAt() {
      return parse.stoppedAt;
    },
    stopAt: (pos) => {
      parse.stopAt(pos);
    },
    advance: () => {
      const tree = parse.advance();

      if (tree === null) return null;

      if (!resolved) {
        const names = collectReferences(tree, sourceOf(options)).links;

        if (!sameNames(links, names)) {
          links = names;
          resolved = true;
          const stop = parse.stoppedAt;
          parse = start(grammar.configure(literalBrackets(links)), []);

          if (stop !== null) parse.stopAt(stop);

          return null;
        }
      }

      labels.set(tree, links);

      return tree;
    },
  };
};
