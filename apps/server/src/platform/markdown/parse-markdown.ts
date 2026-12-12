import { imageSyntax } from "@analemma/directives";
import {
  type MarkdownDocument,
  createMarkdownParser,
} from "@analemma/markdown-parser";

const parser = createMarkdownParser({ directives: [imageSyntax] });

/** Markdown の構文木の1ノード。 */
export type MarkdownNode =
  | MarkdownDocument["tree"]
  | MarkdownDocument["tree"]["children"][number];

/** Markdown の本文を解析し、構文木の根ノードを返す。 */
export const parseMarkdown = (body: string): MarkdownDocument["tree"] =>
  parser.parse(body).tree;
