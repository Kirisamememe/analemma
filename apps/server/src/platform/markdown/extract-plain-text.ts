import { imageSyntax } from "@analemma/directives";
import { createMarkdownParser } from "@analemma/markdown-parser";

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

/** Markdown の文字列から記法・URL・画像・directive を除き、空白をつめた地の文を返す。 */
export const extractPlainText = (body: string): string => {
  if (body.trim() === "") return "";

  return readNode(parser.parse(body).tree).replaceAll(/\s+/gv, " ").trim();
};
