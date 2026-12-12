import { ARTICLE_OPENING_MAX_LENGTH } from "@analemma/contract";

import {
  type MarkdownNode,
  parseMarkdown,
} from "@/platform/markdown/parse-markdown";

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

const truncate = (text: string, max: number): string => {
  if (text.length <= max) return text;

  let result = "";

  for (const char of text) {
    if (result.length + char.length > max) break;

    result += char;
  }

  return result.trimEnd();
};

/** 記事の本文から下書き一覧用の書き出しを作る。 */
export const toArticleOpening = (body: string): string => {
  if (body.trim() === "") return "";

  const plain = readNode(parseMarkdown(body)).replaceAll(/\s+/gv, " ").trim();

  return truncate(plain, ARTICLE_OPENING_MAX_LENGTH);
};
