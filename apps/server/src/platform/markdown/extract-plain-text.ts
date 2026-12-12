import { imageSyntax } from "@analemma/directives";
import {
  type MarkdownDocument,
  createMarkdownParser,
} from "@analemma/markdown-parser";

const parser = createMarkdownParser({ directives: [imageSyntax] });

type MarkdownNode =
  | MarkdownDocument["tree"]
  | MarkdownDocument["tree"]["children"][number];

const readNode = (node: MarkdownNode): string => {
  switch (node.type) {
    case "image":
    case "imageReference":
    case "leafDirective":
    case "containerDirective":
    case "textDirective":
    case "html":
    case "thematicBreak":
    case "definition":
    case "footnoteDefinition":
    case "footnoteReference":
    case "yaml":
      return "";
    case "break":
      return " ";
    case "text":
    case "inlineCode":
    case "code":
      return node.value;
    case "paragraph":
    case "heading":
    case "tableCell":
    case "strong":
    case "emphasis":
    case "delete":
    case "link":
    case "linkReference":
      return node.children.map((child) => readNode(child)).join("");
    case "root":
    case "blockquote":
    case "list":
    case "listItem":
    case "table":
    case "tableRow":
      return node.children
        .map((child) => readNode(child))
        .filter((text) => text !== "")
        .join(" ");
  }
};

/** Markdown の本文から、見出しや装飾・画像・directive を除いたプレーンテキストを取り出す。 */
export const extractPlainText = (body: string): string =>
  readNode(parser.parse(body).tree);
