import { ARTICLE_OPENING_MAX_LENGTH } from "@analemma/contract";
import { imageSyntax } from "@analemma/directives";
import {
  createMarkdownParser,
  type MarkdownDocument,
} from "@analemma/markdown-parser";

const parser = createMarkdownParser({ directives: [imageSyntax] });

type SyntaxNode = {
  /** mdast ノードの型名。 */
  readonly type: string;
  /** 葉ノードの文字列。 */
  readonly value?: string;
  /** 子ノードの配列。 */
  readonly children?: readonly SyntaxNode[];
};

const SKIPPED_NODES = new Set([
  "image",
  "imageReference",
  "leafDirective",
  "containerDirective",
  "textDirective",
  "html",
  "thematicBreak",
  "definition",
  "footnoteDefinition",
  "footnoteReference",
]);

const INLINE_CONTAINERS = new Set([
  "paragraph",
  "heading",
  "tableCell",
  "strong",
  "emphasis",
  "delete",
  "link",
  "linkReference",
]);

const readNode = (node: SyntaxNode): string => {
  if (SKIPPED_NODES.has(node.type)) return "";

  if (node.type === "break") return " ";

  if (
    node.type === "text" ||
    node.type === "inlineCode" ||
    node.type === "code"
  ) {
    return node.value ?? "";
  }

  if (node.children === undefined) return "";

  if (INLINE_CONTAINERS.has(node.type)) {
    return node.children.map((child) => readNode(child)).join("");
  }

  return node.children
    .map((child) => readNode(child))
    .filter((text) => text !== "")
    .join(" ");
};

const truncate = (text: string, max: number): string => {
  if (text.length <= max) return text;

  let result = "";

  for (const char of text) {
    if (result.length + char.length > max) break;

    result += char;
  }

  return result.trimEnd();
};

const toPlainText = (tree: MarkdownDocument["tree"]): string =>
  readNode(tree).replaceAll(/\s+/gv, " ").trim();

/** 本文の Markdown から記号・URL・画像・directive を除き、書き出しを160文字まで取り出す。 */
export const extractOpening = (body: string): string => {
  if (body.trim() === "") return "";

  const text = toPlainText(parser.parse(body).tree);

  return truncate(text, ARTICLE_OPENING_MAX_LENGTH);
};
