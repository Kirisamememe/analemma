import { imageSyntax } from "@analemma/directives";
import { createMarkdownParser } from "@analemma/markdown-parser";

const parser = createMarkdownParser({ directives: [imageSyntax] });

/** Markdown の構文木の1ノード。 */
export type MarkdownNode = {
  /** mdast ノードの型名。 */
  readonly type: string;
  /** 葉ノードの文字列。 */
  readonly value?: string;
  /** 子ノードの配列。 */
  readonly children?: readonly MarkdownNode[];
};

/** Markdown の本文を解析し、構文木の根ノードを返す。 */
export const parseMarkdown = (body: string): MarkdownNode =>
  parser.parse(body).tree;
